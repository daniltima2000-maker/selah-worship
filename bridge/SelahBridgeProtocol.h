#import <Foundation/Foundation.h>
#import <CoreFoundation/CoreFoundation.h>
#import <math.h>

// Decode only the fixed song keys and stop. Never accept an arbitrary key code.
static NSDictionary *SelahDecodeCommand(NSDictionary *root, NSTimeInterval now) {
    if (![root isKindOfClass:NSDictionary.class] || ![root[@"topic"] isEqual:@"realtime:selah-ableton"] || ![root[@"event"] isEqual:@"broadcast"]) return nil;
    NSDictionary *envelope = root[@"payload"];
    if (![envelope isKindOfClass:NSDictionary.class]) return nil;
    NSString *event = envelope[@"event"];
    if (![@[@"ableton_song", @"ableton_stop"] containsObject:event ?: @""]) return nil;
    NSDictionary *payload = envelope[@"payload"];
    if (![payload isKindOfClass:NSDictionary.class]) return nil;
    NSString *command = payload[@"command"], *sender = payload[@"sender"];
    NSNumber *sentAt = payload[@"sentAt"];
    if (![command isKindOfClass:NSString.class] || ![[NSUUID alloc] initWithUUIDString:command]) return nil;
    if (![sender isKindOfClass:NSString.class] || ![@[@"danil@selah.team", @"pavel@selah.team", @"ivan@selah.team"] containsObject:sender.lowercaseString]) return nil;
    if (![sentAt isKindOfClass:NSNumber.class] || CFGetTypeID((__bridge CFTypeRef)sentAt) == CFBooleanGetTypeID()) return nil;
    double age = now * 1000 - sentAt.doubleValue;
    if (!isfinite(age) || age > 15000 || age < -30000) return nil;
    if ([event isEqualToString:@"ableton_stop"]) return @{@"id":command.lowercaseString, @"code":@35, @"key":@"P", @"action":@"пауза / стоп"};
    NSNumber *song = payload[@"song"];
    if (![song isKindOfClass:NSNumber.class] || CFGetTypeID((__bridge CFTypeRef)song) == CFBooleanGetTypeID()) return nil;
    double number = song.doubleValue;
    if (!isfinite(number) || number < 1 || number > 9 || floor(number) != number) return nil;
    NSArray *codes = @[@18,@19,@20,@21,@23,@22,@26,@28,@25];
    NSString *key = [NSString stringWithFormat:@"%ld", (long)song.integerValue];
    return @{@"id":command.lowercaseString, @"code":codes[song.integerValue-1], @"key":key, @"action":[@"песня " stringByAppendingString:key]};
}
