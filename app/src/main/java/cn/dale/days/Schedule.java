package cn.dale.days;

import java.time.*;
import java.util.*;

final class Schedule {
    long when = Long.MAX_VALUE;
    final List<String> messages = new ArrayList<>();
    final List<String> ringing = new ArrayList<>();

    void add(String title, List<String> dates, String time, Set<String> done,
             int ahead, boolean ring, long after, ZoneId zone) {
        LocalTime at = LocalTime.parse(time);
        LocalDate start = Instant.ofEpochMilli(after).atZone(zone).toLocalDate().plusDays(ahead);
        int i = Collections.binarySearch(dates, start.toString());
        for (i = i < 0 ? -1-i : i; i < dates.size(); i++) {
            String s = dates.get(i);
            if (done.contains(s)) continue;
            long trigger = LocalDate.parse(s).minusDays(ahead).atTime(at).atZone(zone).toInstant().toEpochMilli();
            if (trigger <= after) continue;
            if (trigger > when) return;
            if (trigger < when) {
                when = trigger;
                messages.clear();
                ringing.clear();
            }
            messages.add((ahead == 0 ? "今天 " : "还有 " + ahead + " 天 · ") + title + "  " + time);
            if (ahead == 0 && ring) ringing.add(title);
            return;
        }
    }
}
