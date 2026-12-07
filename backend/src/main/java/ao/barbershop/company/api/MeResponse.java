package ao.barbershop.company.api;

import java.util.List;
import java.util.UUID;

public record MeResponse(UUID id, String name, String email, String phone, List<String> roles, TenantInfo tenant) {

    public record TenantInfo(UUID id, String name) {
    }
}
