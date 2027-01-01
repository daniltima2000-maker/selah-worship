import SwiftUI
import AppKit
import ApplicationServices

@MainActor
final class BridgeModel: ObservableObject {
    @Published var running = false
    @Published var connected = false
    @Published var status = "Ожидание настройки"
    @Published var lastSignal = "—"
    private var socket: URLSessionWebSocketTask?, heartbeat: Timer?
    private var reconnect: Task<Void, Never>?
    private var generation = 0, ref = 1, reconnectAttempt = 0
    private var lastCommand = ""
    private let project = "krseodesvmylmlpjubrj"
    private let apiKey = "sb_publishable_kFRDvyONw51UFqOPi3AeqA_cQuzAW3Z"
    private let topic = "realtime:selah-ableton"

    func toggle() { running ? stop() : start() }
    func start() {
        let prompt = [kAXTrustedCheckOptionPrompt.takeUnretainedValue() as String: true] as CFDictionary
        guard AXIsProcessTrustedWithOptions(prompt) else { status = "Разрешите Selah Bridge в Универсальном доступе"; return }
        running = true; generation += 1; reconnectAttempt = 0; connect(generation)
    }
    func stop() {
        running = false; connected = false; generation += 1
        reconnect?.cancel(); reconnect = nil; heartbeat?.invalidate(); heartbeat = nil
        socket?.cancel(with: .normalClosure, reason: nil); socket = nil; status = "Bridge остановлен"
    }
    func testNext() { sendKey(code: 45, label: "N", action: "следующий мультитрек") }
    func testStop() { sendKey(code: 35, label: "P", action: "стоп") }

    private func connect(_ token: Int) {
        guard running, token == generation else { return }
        status = reconnectAttempt == 0 ? "Подключение к Supabase Realtime…" : "Переподключение…"
        var components = URLComponents(string: "wss://\(project).supabase.co/realtime/v1/websocket")!
        components.queryItems = [URLQueryItem(name: "apikey", value: apiKey), URLQueryItem(name: "vsn", value: "1.0.0")]
        let task = URLSession.shared.webSocketTask(with: components.url!); socket = task; task.resume()
        send(event: "phx_join", payload: ["config": ["broadcast": ["ack": false, "self": false], "presence": ["enabled": false], "private": false]], joinRef: "1")
        receive(token)
        heartbeat?.invalidate()
        heartbeat = Timer.scheduledTimer(withTimeInterval: 25, repeats: true) { _ in Task { @MainActor in self.sendHeartbeat() } }
    }

    private func receive(_ token: Int) {
        socket?.receive { [weak self] result in
            Task { @MainActor in
                guard let self, self.running, token == self.generation else { return }
                switch result {
                case .success(let message):
                    self.reconnectAttempt = 0
                    if case .string(let text) = message { self.handle(text) }
                    self.receive(token)
                case .failure: self.scheduleReconnect(token)
                }
            }
        }
    }

    private func handle(_ text: String) {
        guard let data = text.data(using: .utf8), let root = try? JSONSerialization.jsonObject(with: data) as? [String: Any] else { return }
        let event = root["event"] as? String ?? ""
        if event == "phx_reply", let payload = root["payload"] as? [String: Any], payload["status"] as? String == "ok" {
            connected = true; status = "Selah Bridge включён — ожидаю команды с телефона"; return
        }
        guard event == "broadcast", let envelope = root["payload"] as? [String: Any], let commandEvent = envelope["event"] as? String, ["ableton_next", "ableton_stop"].contains(commandEvent) else { return }
        let payload = envelope["payload"] as? [String: Any]
        let command = "\(commandEvent):\(String(describing: payload?["command"] ?? UUID().uuidString))"
        guard command != lastCommand else { return }
        lastCommand = command
        if commandEvent == "ableton_stop" { sendKey(code: 35, label: "P", action: "стоп") }
        else { sendKey(code: 45, label: "N", action: "следующий мультитрек") }
    }

    private func send(event: String, payload: [String: Any], joinRef: String?) {
        guard let socket else { return }; ref += 1
        let object: [String: Any?] = ["topic": event == "heartbeat" ? "phoenix" : topic, "event": event, "payload": payload, "ref": String(ref), "join_ref": joinRef]
        guard let data = try? JSONSerialization.data(withJSONObject: object.compactMapValues { $0 }), let text = String(data: data, encoding: .utf8) else { return }
        socket.send(.string(text)) { [weak self] error in
            guard error != nil else { return }
            Task { @MainActor in self?.scheduleReconnect(self?.generation ?? -1) }
        }
    }
    private func sendHeartbeat() { guard running else { return }; send(event: "heartbeat", payload: [:], joinRef: nil) }
    private func scheduleReconnect(_ token: Int) {
        guard running, token == generation, reconnect == nil else { return }
        connected = false; socket?.cancel(); socket = nil; heartbeat?.invalidate(); heartbeat = nil; reconnectAttempt += 1
        let delay = min(30, max(2, 1 << min(reconnectAttempt, 4))); status = "Связь потеряна — повтор через \(delay) сек."
        reconnect = Task { [weak self] in
            try? await Task.sleep(for: .seconds(delay)); guard !Task.isCancelled else { return }
            await MainActor.run { guard let self else { return }; self.reconnect = nil; self.connect(token) }
        }
    }

    private func sendKey(code: CGKeyCode, label: String, action: String) {
        let live = NSWorkspace.shared.runningApplications.first {
            let name = $0.localizedName ?? ""
            return name == "Live" || name.localizedCaseInsensitiveContains("Ableton Live")
        }
        guard let live else { status = "Live не запущен"; return }
        guard AXIsProcessTrusted() else { status = "Нет доступа к клавиатуре. Разрешите Bridge в Универсальном доступе"; return }
        live.activate(options: [.activateAllWindows])
        DispatchQueue.main.asyncAfter(deadline: .now() + 0.15) { [weak self] in
            let source = CGEventSource(stateID: .hidSystemState)
            let down = CGEvent(keyboardEventSource: source, virtualKey: code, keyDown: true)
            let up = CGEvent(keyboardEventSource: source, virtualKey: code, keyDown: false)
            down?.post(tap: .cghidEventTap); up?.post(tap: .cghidEventTap)
            self?.lastSignal = Date.now.formatted(date: .omitted, time: .standard)
            self?.status = "Live: \(action) — клавиша \(label)"
        }
    }
}

@main struct SelahBridgeApp: App {
    @StateObject private var model = BridgeModel()
    var body: some Scene { WindowGroup {
        VStack(alignment: .leading, spacing: 16) {
            HStack { VStack(alignment: .leading, spacing: 3) { Text("SELAH").font(.system(size: 30, weight: .light, design: .serif)).foregroundStyle(.yellow); Text("BRIDGE · REALTIME").font(.caption).tracking(3).foregroundStyle(.secondary) }; Spacer(); Circle().fill(model.connected ? Color.green : (model.running ? Color.orange : Color.gray)).frame(width: 12, height: 12) }
            Text("Телефон → N: следующий · P: стоп → Live").font(.headline)
            Text("Откройте Live и оставьте Bridge включённым во время служения.").font(.subheadline).foregroundStyle(.secondary)
            HStack { Button("Проверить N") { model.testNext() }; Button("Проверить P") { model.testStop() } }
            Divider(); Text(model.status).foregroundStyle(model.connected ? .green : .secondary); Text("Последний сигнал: \(model.lastSignal)").font(.caption).foregroundStyle(.secondary)
            Button(model.running ? "Остановить Bridge" : "Включить Bridge") { model.toggle() }.buttonStyle(.borderedProminent).tint(.yellow).foregroundStyle(.black)
        }.padding(24).frame(width: 500, height: 340).preferredColorScheme(.dark)
    }.windowResizability(.contentSize) }
}
