package com.example.Hack.Overflow.Model;

import com.fasterxml.jackson.annotation.JsonProperty;
import jakarta.persistence.*;
import lombok.Data;


@Data
@Entity
@Table(name = "users")
public class User {
    @Id
    @GeneratedValue
    private Long id;

    private String email;
    // Accepted on signup, never serialized in responses (users are nested in appointments/clinics)
    @JsonProperty(access = JsonProperty.Access.WRITE_ONLY)
    private String password;
    private String fullName;
private String imageUrl;

    @Enumerated(EnumType.STRING)
    private USER_ROLE role;
@Embedded
private Address address;
    @PrePersist
    @PreUpdate
    public void setDefaultImage() {
        if (this.imageUrl == null || this.imageUrl.trim().isEmpty()) {
            this.imageUrl = "https://cdn.pixabay.com/photo/2016/08/08/09/17/avatar-1577909_1280.png";
        }
    }
}