package ao.barbershop.company.api;

import ao.barbershop.company.UserService;
import ao.barbershop.company.UserSummary;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;

/** Lista de utilizadores do tenant, para ligar sócios e profissionais a um utilizador. */
@RestController
@RequestMapping("/api/v1/users")
public class UserController {

    private final UserService userService;

    public UserController(UserService userService) {
        this.userService = userService;
    }

    @GetMapping
    @PreAuthorize("hasAnyRole('PARTNER', 'MANAGER')")
    public List<UserSummary> list() {
        return userService.list();
    }
}
