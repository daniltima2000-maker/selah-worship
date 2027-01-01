// No network, application launch, or actual keyboard events.
#define main SelahApplicationMain
#import "SelahBridge.m"
#undef main

@interface RecordingBridge : BridgeController
@property NSMutableArray<NSNumber *> *keys;
@end
@implementation RecordingBridge
- (void)sendKey:(CGKeyCode)code label:(NSString *)label action:(NSString *)action {
    (void)label; (void)action;
    [self.keys addObject:@(code)];
}
@end

static NSMutableDictionary *message(NSString *event, id song) {
    NSMutableDictionary *payload = [@{@"command":NSUUID.UUID.UUIDString, @"sentAt":@(NSDate.date.timeIntervalSince1970*1000), @"sender":@"danil@selah.team"} mutableCopy];
    if(song) payload[@"song"]=song;
    return [@{@"topic":@"realtime:selah-ableton", @"event":@"broadcast", @"payload":[@{@"event":event,@"payload":payload} mutableCopy]} mutableCopy];
}
static void deliver(RecordingBridge *bridge, NSDictionary *msg) {
    NSData *data=[NSJSONSerialization dataWithJSONObject:msg options:0 error:nil];
    [bridge handle:[[NSString alloc] initWithData:data encoding:NSUTF8StringEncoding]];
}
static void require(BOOL condition, NSString *reason) {
    if(!condition){fprintf(stderr,"FAIL: %s\n",reason.UTF8String);exit(1);}
}
int main(void) {
    @autoreleasepool {
        RecordingBridge *bridge=[RecordingBridge new]; bridge.keys=[NSMutableArray array];
        for(int i=1;i<=9;i++)deliver(bridge,message(@"ableton_song",@(i)));
        require([bridge.keys isEqual:@[@18,@19,@20,@21,@23,@22,@26,@28,@25]],@"physical song keys 1–9");
        deliver(bridge,message(@"ableton_stop",nil));require(bridge.keys.lastObject.intValue==35,@"P stop");
        NSUInteger count=bridge.keys.count;
        for(id value in @[@0,@10,@(-1),@1.5,@YES,@"2",NSNull.null])deliver(bridge,message(@"ableton_song",value));
        deliver(bridge,message(@"ableton_song",nil));deliver(bridge,message(@"ableton_next",@1));
        NSMutableDictionary *bad=message(@"ableton_song",@1);bad[@"payload"][@"payload"][@"sentAt"]=@(NSDate.date.timeIntervalSince1970*1000-16000);deliver(bridge,bad);
        bad=message(@"ableton_song",@1);bad[@"payload"][@"payload"][@"sentAt"]=@(NSDate.date.timeIntervalSince1970*1000+31000);deliver(bridge,bad);
        bad=message(@"ableton_song",@1);bad[@"payload"][@"payload"][@"sender"]=@"arina@selah.team";deliver(bridge,bad);
        bad=message(@"ableton_song",@1);bad[@"payload"][@"payload"][@"command"]=NSNull.null;deliver(bridge,bad);
        bad=message(@"ableton_song",@1);bad[@"topic"]=@"realtime:other";deliver(bridge,bad);
        deliver(bridge,@{@"event":@"broadcast",@"payload":@"invalid"});[bridge handle:@"not JSON"];
        require(bridge.keys.count==count,@"reject invalid, stale, legacy and unauthorized payloads");
        NSDictionary *a=message(@"ableton_song",@3),*b=message(@"ableton_song",@4);
        deliver(bridge,a);deliver(bridge,a);deliver(bridge,b);deliver(bridge,a);
        require(bridge.keys.count==count+2,@"dedupe A/A and A/B/A");
        bad=message(@"ableton_song",@9);bad[@"payload"][@"payload"][@"sender"]=@"pavel@selah.team";deliver(bridge,bad);
        require(bridge.keys.lastObject.intValue==25,@"Pavel can send song 9");
        NSUInteger beforeIvan = bridge.keys.count;
        for (NSString *event in @[@"ableton_song", @"ableton_stop"]) {
            NSMutableDictionary *ivan = message(event, [event isEqual:@"ableton_song"] ? @6 : nil);
            ivan[@"payload"][@"payload"][@"sender"] = @"ivan@selah.team";
            deliver(bridge, ivan);
        }
        require(bridge.keys.count == beforeIvan + 2 && [bridge.keys[beforeIvan] intValue] == 22 && bridge.keys.lastObject.intValue == 35, @"Ivan can switch and stop");
        puts("PASS: numbered keys, stop, strict validation, freshness, authorized controllers, deduplication; no live keys sent.");
    }
    return 0;
}
