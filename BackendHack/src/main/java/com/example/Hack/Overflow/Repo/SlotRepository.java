package com.example.Hack.Overflow.Repo;

import com.example.Hack.Overflow.Model.Slot;
import com.example.Hack.Overflow.Model.SlotStatus;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDateTime;
import java.util.List;

public interface SlotRepository extends JpaRepository<Slot, Long> {

    // Atomic compare-and-set: the condition lives inside the UPDATE. Returns 1 if this caller won.
    @Transactional
    @Modifying(clearAutomatically = true, flushAutomatically = true)
    @Query("update Slot s set s.status = :booked where s.id = :id and s.status = :free and s.startTime > :now")
    int claim(@Param("id") Long id, @Param("now") LocalDateTime now,
              @Param("booked") SlotStatus booked, @Param("free") SlotStatus free);

    @Transactional
    @Modifying
    @Query("update Slot s set s.status = :free where s.id = :id and s.status = :booked")
    int release(@Param("id") Long id, @Param("booked") SlotStatus booked, @Param("free") SlotStatus free);

    @Query("select s from Slot s where s.doctor.id = :doctorId and s.startTime >= :from and s.startTime < :to " +
            "and s.startTime > :now and s.status = :free order by s.startTime")
    List<Slot> findFree(@Param("doctorId") Long doctorId, @Param("from") LocalDateTime from,
                        @Param("to") LocalDateTime to, @Param("now") LocalDateTime now,
                        @Param("free") SlotStatus free);

    @Query("select s from Slot s where s.doctor.id = :doctorId and s.startTime >= :from and s.startTime < :to " +
            "order by s.startTime")
    List<Slot> findInRange(@Param("doctorId") Long doctorId, @Param("from") LocalDateTime from,
                           @Param("to") LocalDateTime to);

    @Transactional
    @Modifying
    @Query("delete from Slot s where s.doctor.id = :doctorId and s.startTime > :now and s.status = :free " +
            "and not exists (select a.id from Appointment a where a.slot = s)")
    int deleteFutureFree(@Param("doctorId") Long doctorId, @Param("now") LocalDateTime now,
                         @Param("free") SlotStatus free);

    @Transactional
    @Modifying
    @Query(value = "INSERT INTO slot (doctor_id, start_time, end_time, status) VALUES (:d, :s, :e, 'FREE') " +
            "ON CONFLICT (doctor_id, start_time) DO NOTHING", nativeQuery = true)
    int insertIfAbsent(@Param("d") Long doctorId, @Param("s") LocalDateTime start, @Param("e") LocalDateTime end);
}
