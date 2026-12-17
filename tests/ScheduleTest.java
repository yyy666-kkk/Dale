package cn.dale.days;
import java.time.*;
import java.util.*;

public class ScheduleTest {
 static final ZoneId zone=ZoneId.of("Asia/Shanghai");
 static long time(String date){return LocalDateTime.parse(date).atZone(zone).toInstant().toEpochMilli();}
 static void check(boolean ok){if(!ok)throw new AssertionError();}
 public static void main(String[] args){
   List<String> dates=List.of("2026-01-01","2027-01-01","2028-01-01");
   Schedule a=new Schedule();
   for(int n:new int[]{0,1,3,7})
     a.add("A",dates,"09:00",Set.of(),n,true,time("2026-12-25T09:00"),zone);
   check(a.when==time("2026-12-29T09:00")&&a.ringing.isEmpty()&&a.messages.size()==1);
   Schedule b=new Schedule();
   for(String name:List.of("A","B"))
     b.add(name,dates,"09:00",Set.of(),0,name.equals("A"),time("2026-12-31T09:01"),zone);
   check(b.when==time("2027-01-01T09:00")&&b.ringing.equals(List.of("A"))&&b.messages.size()==2);
   Schedule c=new Schedule();
   c.add("A",dates,"09:00",Set.of("2027-01-01"),0,true,time("2026-12-31T09:01"),zone);
   check(c.when==time("2028-01-01T09:00"));
   Schedule d=new Schedule();
   d.add("A",List.of("2026-12-31"),"10:00",Set.of(),0,true,time("2026-12-31T10:00"),zone);
   check(d.when==Long.MAX_VALUE);
   System.out.println("PASS - year boundary, advance notifications, simultaneous alerts and completion");
 }
}
