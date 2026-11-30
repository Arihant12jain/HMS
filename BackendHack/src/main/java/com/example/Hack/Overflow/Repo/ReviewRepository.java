package com.example.Hack.Overflow.Repo;

import com.example.Hack.Overflow.Model.Review;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.List;

public interface ReviewRepository extends JpaRepository<Review, Long> {

    @Query("SELECT r FROM Review r JOIN FETCH r.patient WHERE r.doctor.id = :doctorId AND r.patient.id = :patientId")
    Review findByDoctorAndPatient(@Param("doctorId") Long doctorId, @Param("patientId") Long patientId);

    @Query("SELECT r FROM Review r JOIN FETCH r.patient WHERE r.doctor.id = :doctorId ORDER BY r.createdAt DESC, r.id DESC")
    List<Review> findForDoctorNewestFirst(@Param("doctorId") Long doctorId);

    @Query("SELECT r.doctor.id, AVG(r.rating), COUNT(r) FROM Review r GROUP BY r.doctor.id")
    List<Object[]> findSummaries();
}
