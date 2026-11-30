package com.example.Hack.Overflow.Repo;

import com.example.Hack.Overflow.Model.Clinic;
import com.example.Hack.Overflow.Model.User;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.List;



public interface ClinicRepository extends JpaRepository<Clinic,Long> {
   public Clinic findByDoctor(User doctor);

   Clinic getClinicByDoctorId(long id);

   @Query("SELECT c FROM Clinic c WHERE LOWER(c.Speciality) LIKE LOWER(CONCAT('%', :query, '%')) " +
           "OR LOWER(c.ClinicName) LIKE LOWER(CONCAT('%', :query, '%'))")
   List<Clinic> searchBySpecialityOrName(@Param("query") String query);
}
