#import <Cocoa/Cocoa.h>
#import <ApplicationServices/ApplicationServices.h>
#import "SelahBridgeProtocol.h"

static NSString * const SelahProject = @"krseodesvmylmlpjubrj";
static NSString * const SelahAPIKey = @"sb_publishable_kFRDvyONw51UFqOPi3AeqA_cQuzAW3Z";
static NSString * const SelahTopic = @"realtime:selah-ableton";

@interface BridgeController : NSObject <NSApplicationDelegate>
@property NSWindow *window;
@property NSTextField *statusLabel;
@property NSTextField *lastSignalLabel;
@property NSView *connectionDot;
@property NSButton *toggleButton;
@property NSPopUpButton *songPicker;
@property NSURLSessionWebSocketTask *socket;
@property NSURLSession *session;
@property NSTimer *heartbeat;
@property BOOL running;
@property BOOL connected;
@property NSInteger generation;
@property NSInteger reference;
@property NSString *joinReference;
@property NSInteger reconnectAttempt;
@property BOOL reconnectScheduled;
@property NSMutableOrderedSet<NSString *> *recentCommands;
@property NSUInteger keySequence;
@end

@implementation BridgeController

- (NSTextField *)label:(NSString *)text size:(CGFloat)size weight:(NSFontWeight)weight color:(NSColor *)color {
    NSTextField *label = [NSTextField labelWithString:text];
    label.font = [NSFont systemFontOfSize:size weight:weight];
    label.textColor = color;
    label.drawsBackground = NO;
    label.bordered = NO;
    return label;
}

- (NSButton *)button:(NSString *)title action:(SEL)action {
    NSButton *button = [NSButton buttonWithTitle:title target:self action:action];
    button.bezelStyle = NSBezelStyleRounded;
    button.controlSize = NSControlSizeLarge;
    return button;
}

- (void)applicationDidFinishLaunching:(NSNotification *)notification {
    (void)notification;
    NSArray *instances = [NSRunningApplication runningApplicationsWithBundleIdentifier:NSBundle.mainBundle.bundleIdentifier];
    if (instances.count > 1) {
        NSAlert *alert = [[NSAlert alloc] init];
        alert.messageText = @"Selah Bridge уже открыт";
        alert.informativeText = @"Закройте предыдущую версию Bridge и откройте это приложение снова.";
        [alert runModal];
        [NSApp terminate:nil];
        return;
    }
    self.recentCommands = [NSMutableOrderedSet orderedSet];
    self.window = [[NSWindow alloc] initWithContentRect:NSMakeRect(0, 0, 540, 340)
                                              styleMask:NSWindowStyleMaskTitled | NSWindowStyleMaskClosable | NSWindowStyleMaskMiniaturizable
                                                backing:NSBackingStoreBuffered defer:NO];
    self.window.title = @"Selah Bridge";
    self.window.appearance = [NSAppearance appearanceNamed:NSAppearanceNameDarkAqua];
    self.window.backgroundColor = [NSColor colorWithRed:0.055 green:0.045 blue:0.035 alpha:1.0];
    self.window.releasedWhenClosed = NO;
    [self.window center];

    NSView *content = self.window.contentView;
    NSTextField *brand = [self label:@"SELAH" size:30 weight:NSFontWeightLight color:[NSColor colorWithRed:0.91 green:0.70 blue:0.30 alpha:1]];
    brand.font = [NSFont fontWithName:@"Georgia" size:30] ?: brand.font;
    NSTextField *subtitle = [self label:@"BRIDGE · REALTIME" size:11 weight:NSFontWeightMedium color:NSColor.secondaryLabelColor];
    NSTextField *headline = [self label:@"Телефон → 1–9: номер песни · P: пауза / стоп → Live" size:15 weight:NSFontWeightSemibold color:NSColor.labelColor];
    NSTextField *help = [self label:@"Откройте Live и оставьте Bridge включённым во время служения." size:13 weight:NSFontWeightRegular color:NSColor.secondaryLabelColor];
    self.connectionDot = [[NSView alloc] init];
    self.connectionDot.wantsLayer = YES;
    self.connectionDot.layer.cornerRadius = 6;
    self.connectionDot.layer.backgroundColor = NSColor.systemGrayColor.CGColor;
    self.songPicker = [[NSPopUpButton alloc] initWithFrame:NSZeroRect pullsDown:NO];
    for (NSInteger number=1; number<=9; number++) [self.songPicker addItemWithTitle:[NSString stringWithFormat:@"%ld", (long)number]];
    NSButton *testNext = [self button:@"Проверить песню" action:@selector(testNext:)];
    NSButton *testStop = [self button:@"Проверить P" action:@selector(testStop:)];
    NSBox *divider = [[NSBox alloc] init];
    divider.boxType = NSBoxSeparator;
    self.statusLabel = [self label:@"Ожидание настройки" size:13 weight:NSFontWeightRegular color:NSColor.secondaryLabelColor];
    self.lastSignalLabel = [self label:@"Последний сигнал: —" size:11 weight:NSFontWeightRegular color:NSColor.secondaryLabelColor];
    self.toggleButton = [self button:@"Включить Bridge" action:@selector(toggle:)];
    self.toggleButton.bezelColor = [NSColor colorWithRed:0.91 green:0.70 blue:0.30 alpha:1];

    for (NSView *view in @[brand, subtitle, headline, help, self.connectionDot, self.songPicker, testNext, testStop, divider, self.statusLabel, self.lastSignalLabel, self.toggleButton]) {
        view.translatesAutoresizingMaskIntoConstraints = NO;
        [content addSubview:view];
    }
    [NSLayoutConstraint activateConstraints:@[
        [brand.leadingAnchor constraintEqualToAnchor:content.leadingAnchor constant:24], [brand.topAnchor constraintEqualToAnchor:content.topAnchor constant:21],
        [subtitle.leadingAnchor constraintEqualToAnchor:brand.leadingAnchor], [subtitle.topAnchor constraintEqualToAnchor:brand.bottomAnchor constant:1],
        [self.connectionDot.trailingAnchor constraintEqualToAnchor:content.trailingAnchor constant:-26], [self.connectionDot.centerYAnchor constraintEqualToAnchor:brand.centerYAnchor], [self.connectionDot.widthAnchor constraintEqualToConstant:12], [self.connectionDot.heightAnchor constraintEqualToConstant:12],
        [headline.leadingAnchor constraintEqualToAnchor:brand.leadingAnchor], [headline.topAnchor constraintEqualToAnchor:subtitle.bottomAnchor constant:20],
        [help.leadingAnchor constraintEqualToAnchor:brand.leadingAnchor], [help.topAnchor constraintEqualToAnchor:headline.bottomAnchor constant:9],
        [self.songPicker.leadingAnchor constraintEqualToAnchor:brand.leadingAnchor], [self.songPicker.centerYAnchor constraintEqualToAnchor:testNext.centerYAnchor], [self.songPicker.widthAnchor constraintEqualToConstant:60],
        [testNext.leadingAnchor constraintEqualToAnchor:self.songPicker.trailingAnchor constant:10], [testNext.topAnchor constraintEqualToAnchor:help.bottomAnchor constant:16],
        [testStop.leadingAnchor constraintEqualToAnchor:testNext.trailingAnchor constant:10], [testStop.centerYAnchor constraintEqualToAnchor:testNext.centerYAnchor],
        [divider.leadingAnchor constraintEqualToAnchor:brand.leadingAnchor], [divider.trailingAnchor constraintEqualToAnchor:content.trailingAnchor constant:-24], [divider.topAnchor constraintEqualToAnchor:testNext.bottomAnchor constant:17],
        [self.statusLabel.leadingAnchor constraintEqualToAnchor:brand.leadingAnchor], [self.statusLabel.topAnchor constraintEqualToAnchor:divider.bottomAnchor constant:16],
        [self.lastSignalLabel.leadingAnchor constraintEqualToAnchor:brand.leadingAnchor], [self.lastSignalLabel.topAnchor constraintEqualToAnchor:self.statusLabel.bottomAnchor constant:8],
        [self.toggleButton.leadingAnchor constraintEqualToAnchor:brand.leadingAnchor], [self.toggleButton.bottomAnchor constraintEqualToAnchor:content.bottomAnchor constant:-22], [self.toggleButton.widthAnchor constraintGreaterThanOrEqualToConstant:170]
    ]];
    [self.window makeKeyAndOrderFront:nil];
    [NSApp activateIgnoringOtherApps:YES];
}

- (BOOL)applicationShouldTerminateAfterLastWindowClosed:(NSApplication *)sender { (void)sender; return YES; }

- (void)setStatus:(NSString *)text connected:(BOOL)connected {
    dispatch_async(dispatch_get_main_queue(), ^{
        self.connected = connected;
        self.statusLabel.stringValue = text;
        self.statusLabel.textColor = connected ? NSColor.systemGreenColor : NSColor.secondaryLabelColor;
        self.connectionDot.layer.backgroundColor = (connected ? NSColor.systemGreenColor : (self.running ? NSColor.systemOrangeColor : NSColor.systemGrayColor)).CGColor;
    });
}

- (void)toggle:(id)sender { (void)sender; self.running ? [self stopBridge] : [self startBridge]; }
- (void)testNext:(id)sender {
    (void)sender;
    NSArray *codes = @[@18,@19,@20,@21,@23,@22,@26,@28,@25];
    NSInteger index = self.songPicker.indexOfSelectedItem;
    if (index < 0 || index > 8) return;
    NSString *key = [NSString stringWithFormat:@"%ld", (long)index+1];
    [self sendKey:[codes[index] unsignedShortValue] label:key action:[@"песня " stringByAppendingString:key]];
}
- (void)testStop:(id)sender { (void)sender; [self sendKey:35 label:@"P" action:@"стоп"]; }

- (void)startBridge {
    NSDictionary *options = @{(__bridge NSString *)kAXTrustedCheckOptionPrompt: @YES};
    if (!AXIsProcessTrustedWithOptions((__bridge CFDictionaryRef)options)) {
        [self setStatus:@"Разрешите Selah Bridge в Универсальном доступе" connected:NO];
        return;
    }
    self.running = YES;
    self.generation += 1;
    self.reconnectAttempt = 0;
    self.reconnectScheduled = NO;
    self.toggleButton.title = @"Остановить Bridge";
    [self connect:self.generation];
}

- (void)stopBridge {
    self.running = NO;
    self.generation += 1;
    [self.heartbeat invalidate]; self.heartbeat = nil;
    [self.socket cancelWithCloseCode:NSURLSessionWebSocketCloseCodeNormalClosure reason:nil]; self.socket = nil;
    [self.session invalidateAndCancel]; self.session = nil;
    self.reconnectScheduled = NO;
    self.toggleButton.title = @"Включить Bridge";
    [self setStatus:@"Bridge остановлен" connected:NO];
}

- (void)connect:(NSInteger)token {
    if (!self.running || token != self.generation) return;
    self.reconnectScheduled = NO;
    [self setStatus:(self.reconnectAttempt == 0 ? @"Подключение к Supabase Realtime…" : @"Переподключение…") connected:NO];
    NSString *address = [NSString stringWithFormat:@"wss://%@.supabase.co/realtime/v1/websocket?apikey=%@&vsn=1.0.0", SelahProject, SelahAPIKey];
    self.session = [NSURLSession sessionWithConfiguration:NSURLSessionConfiguration.defaultSessionConfiguration];
    self.socket = [self.session webSocketTaskWithURL:[NSURL URLWithString:address]];
    [self.socket resume];
    [self sendEvent:@"phx_join" payload:@{@"config": @{@"broadcast": @{@"ack": @NO, @"self": @NO}, @"presence": @{@"enabled": @NO}, @"private": @NO}} joinRef:@"1"];
    [self receive:token];
    [self.heartbeat invalidate];
    self.heartbeat = [NSTimer scheduledTimerWithTimeInterval:25 target:self selector:@selector(sendHeartbeat:) userInfo:nil repeats:YES];
}

- (void)receive:(NSInteger)token {
    __weak typeof(self) weakSelf = self;
    NSURLSessionWebSocketTask *connection = self.socket;
    [connection receiveMessageWithCompletionHandler:^(NSURLSessionWebSocketMessage *message, NSError *error) {
        dispatch_async(dispatch_get_main_queue(), ^{
            BridgeController *selfRef = weakSelf;
            if (!selfRef || !selfRef.running || token != selfRef.generation || connection != selfRef.socket) return;
            if (error) { [selfRef scheduleReconnect:token]; return; }
            selfRef.reconnectAttempt = 0;
            if (message.string.length) [selfRef handle:message.string];
            [selfRef receive:token];
        });
    }];
}

- (void)handle:(NSString *)text {
    NSData *data = [text dataUsingEncoding:NSUTF8StringEncoding];
    NSDictionary *root = data ? [NSJSONSerialization JSONObjectWithData:data options:0 error:nil] : nil;
    if (![root isKindOfClass:NSDictionary.class]) return;
    if (![root[@"event"] isKindOfClass:NSString.class]) return;
    NSString *event = root[@"event"];
    NSDictionary *rootPayload = root[@"payload"];
    if (![rootPayload isKindOfClass:NSDictionary.class]) return;
    if ([event isEqualToString:@"phx_reply"] && [root[@"ref"] isEqual:self.joinReference] && [rootPayload[@"status"] isEqual:@"ok"]) {
        [self setStatus:@"Selah Bridge включён — ожидаю команды с телефона" connected:YES];
        return;
    }
    NSDictionary *command = SelahDecodeCommand(root, NSDate.date.timeIntervalSince1970);
    if (!command) return;
    if (!self.recentCommands) self.recentCommands = [NSMutableOrderedSet orderedSet];
    if ([self.recentCommands containsObject:command[@"id"]]) return;
    [self.recentCommands addObject:command[@"id"]];
    if (self.recentCommands.count > 128) [self.recentCommands removeObjectAtIndex:0];
    [self sendKey:[command[@"code"] unsignedShortValue] label:command[@"key"] action:command[@"action"]];
}

- (void)sendEvent:(NSString *)event payload:(NSDictionary *)payload joinRef:(NSString *)joinRef {
    if (!self.socket) return;
    self.reference += 1;
    NSMutableDictionary *object = [@{@"topic": [event isEqualToString:@"heartbeat"] ? @"phoenix" : SelahTopic, @"event": event, @"payload": payload, @"ref": [NSString stringWithFormat:@"%ld", (long)self.reference]} mutableCopy];
    if (joinRef) object[@"join_ref"] = joinRef;
    if ([event isEqualToString:@"phx_join"]) self.joinReference = object[@"ref"];
    NSData *data = [NSJSONSerialization dataWithJSONObject:object options:0 error:nil];
    NSString *json = [[NSString alloc] initWithData:data encoding:NSUTF8StringEncoding];
    NSURLSessionWebSocketTask *connection = self.socket;
    NSInteger token = self.generation;
    [connection sendMessage:[[NSURLSessionWebSocketMessage alloc] initWithString:json] completionHandler:^(NSError *error) { if (error) dispatch_async(dispatch_get_main_queue(), ^{ if (connection == self.socket) [self scheduleReconnect:token]; }); }];
}

- (void)sendHeartbeat:(NSTimer *)timer { (void)timer; if (self.running) [self sendEvent:@"heartbeat" payload:@{} joinRef:nil]; }

- (void)scheduleReconnect:(NSInteger)token {
    if (!self.running || token != self.generation || self.reconnectScheduled) return;
    self.reconnectScheduled = YES;
    [self.heartbeat invalidate]; self.heartbeat = nil;
    [self.socket cancel]; self.socket = nil;
    [self.session invalidateAndCancel]; self.session = nil;
    self.reconnectAttempt += 1;
    NSInteger delay = MIN(30, MAX(2, 1 << MIN(self.reconnectAttempt, 4)));
    [self setStatus:[NSString stringWithFormat:@"Связь потеряна — повтор через %ld сек.", (long)delay] connected:NO];
    dispatch_after(dispatch_time(DISPATCH_TIME_NOW, (int64_t)(delay * NSEC_PER_SEC)), dispatch_get_main_queue(), ^{ if (self.running && token == self.generation) [self connect:token]; });
}

- (void)sendKey:(CGKeyCode)code label:(NSString *)label action:(NSString *)action {
    NSRunningApplication *live = nil;
    for (NSRunningApplication *application in NSWorkspace.sharedWorkspace.runningApplications) {
        NSString *name = application.localizedName ?: @"";
        if ([application.bundleIdentifier hasPrefix:@"com.ableton.live"] || [name isEqualToString:@"Live"] || [name rangeOfString:@"Ableton Live" options:NSCaseInsensitiveSearch].location != NSNotFound) { live = application; break; }
    }
    if (!live) { [self setStatus:@"Live не запущен" connected:self.connected]; return; }
    if (!AXIsProcessTrusted()) { [self setStatus:@"Нет доступа к клавиатуре. Разрешите Selah Bridge в Универсальном доступе" connected:NO]; return; }
    [live activateWithOptions:NSApplicationActivateAllWindows];
    NSInteger token = self.generation;
    NSUInteger sequence = ++self.keySequence;
    pid_t livePID = live.processIdentifier;
    dispatch_after(dispatch_time(DISPATCH_TIME_NOW, (int64_t)(0.15 * NSEC_PER_SEC)), dispatch_get_main_queue(), ^{
        if (token != self.generation || sequence != self.keySequence || live.terminated) return;
        if (NSWorkspace.sharedWorkspace.frontmostApplication.processIdentifier != livePID) { [self setStatus:@"Откройте окно Live и повторите команду" connected:self.connected]; return; }
        CGEventSourceRef source = CGEventSourceCreate(kCGEventSourceStateHIDSystemState);
        CGEventRef down = CGEventCreateKeyboardEvent(source, code, true);
        CGEventRef up = CGEventCreateKeyboardEvent(source, code, false);
        if (down && up) { CGEventSetFlags(down, 0); CGEventSetFlags(up, 0); CGEventPostToPid(livePID, down); CGEventPostToPid(livePID, up); }
        if (down) CFRelease(down); if (up) CFRelease(up); if (source) CFRelease(source);
        NSDateFormatter *formatter = [[NSDateFormatter alloc] init]; formatter.timeStyle = NSDateFormatterMediumStyle; formatter.dateStyle = NSDateFormatterNoStyle;
        self.lastSignalLabel.stringValue = [NSString stringWithFormat:@"Последний сигнал: %@", [formatter stringFromDate:NSDate.date]];
        [self setStatus:[NSString stringWithFormat:@"Live: %@ — клавиша %@", action, label] connected:self.connected];
    });
}

@end

int main(int argc, const char *argv[]) {
    @autoreleasepool {
        NSApplication *application = NSApplication.sharedApplication;
        BridgeController *controller = [[BridgeController alloc] init];
        application.delegate = controller;
        application.activationPolicy = NSApplicationActivationPolicyRegular;
        [application run];
    }
    return 0;
}
