# Known limitations

These behaviors are accepted for now because they affect only implausible edge-case weights. Keep them in mind when reviewing the numeric formatting and target-generation code; revisit them if realistic use cases arise.

## Very small estimated 1RMs can display as zero

Estimated 1RMs are displayed to one decimal place. A technically valid entry such as `0.01 kg × 1` can therefore display as `0.0 kg`. This is accepted because loads that small are outside the app's realistic gym use.

## Targets can exceed the entry weight limit

Targets are calculated to beat the latest entry's estimated 1RM and are not capped to the entry limit of 1,000 kg. With an implausibly large latest entry near that limit, a target may be impossible to log. This is accepted because such loads are outside the app's realistic gym use.
