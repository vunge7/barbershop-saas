package ao.barbershop.company.api;

import ao.barbershop.company.UserService;
import ao.barbershop.company.UserService.UserData;
import ao.barbershop.company.UserSummary;
import ao.barbershop.shared.security.Role;
import jakarta.validation.Valid;
import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotEmpty;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;
import java.util.Set;
import java.util.UUID;

/** Utilizadores do tenant: lista (para ligar sócios e profissionais) e alteração por sócios e gerentes. */
@RestController
@RequestMapping("/api/v1/users")
public class UserController {

    public record UserRequest(
            @NotBlank @Size(max = 150) String name,
            @Email @Size(max = 150) String email,
            @Size(max = 30) String phone,
            @NotNull Boolean active,
            @NotEmpty Set<Role> roles) {

        UserData toData() {
            return new UserData(name, email, phone, active, roles);
        }
    }

    private final UserService userService;

    public UserController(UserService userService) {
        this.userService = userService;
    }

    @GetMapping
    @PreAuthorize("hasAnyRole('PARTNER', 'MANAGER')")
    public List<UserSummary> list() {
        return userService.list();
    }

    @PutMapping("/{id}")
    @PreAuthorize("hasAnyRole('PARTNER', 'MANAGER')")
    public UserSummary update(@PathVariable UUID id, @Valid @RequestBody UserRequest request) {
        return userService.update(id, request.toData());
    }
}
