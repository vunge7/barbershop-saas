package ao.barbershop.support;

import com.jayway.jsonpath.JsonPath;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.MediaType;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.MvcResult;
import org.springframework.test.web.servlet.ResultActions;
import org.springframework.test.web.servlet.request.RequestPostProcessor;

import java.nio.charset.StandardCharsets;
import java.util.UUID;

import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.delete;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;

/** Base dos testes da API: atalhos para pedidos JSON e criação de tenants isolados. */
public abstract class ApiTest extends IntegrationTest {

    @Autowired
    protected MockMvc mvc;
    @Autowired
    protected JdbcTemplate jdbc;

    protected ResultActions getJson(String url, RequestPostProcessor user) throws Exception {
        return mvc.perform(get(url).with(user));
    }

    protected ResultActions postJson(String url, RequestPostProcessor user, String body) throws Exception {
        return mvc.perform(post(url).with(user).contentType(MediaType.APPLICATION_JSON).content(body));
    }

    protected ResultActions putJson(String url, RequestPostProcessor user, String body) throws Exception {
        return mvc.perform(put(url).with(user).contentType(MediaType.APPLICATION_JSON).content(body));
    }

    protected ResultActions deleteJson(String url, RequestPostProcessor user) throws Exception {
        return mvc.perform(delete(url).with(user));
    }

    protected static <T> T read(ResultActions actions, String path) throws Exception {
        MvcResult result = actions.andReturn();
        return JsonPath.read(result.getResponse().getContentAsString(StandardCharsets.UTF_8), path);
    }

    /** Cria um tenant novo, sem dados, para testes que alteram configuração (regras, fechos, ...). */
    protected UUID newTenant() {
        UUID id = UUID.randomUUID();
        jdbc.update("insert into tenant (id, name) values (?, ?)", id, "Teste " + id.toString().substring(0, 8));
        return id;
    }

    /** Provisiona o utilizador (GET /me) e devolve o id de app_user. */
    protected UUID provision(RequestPostProcessor user) throws Exception {
        return UUID.fromString(read(getJson("/api/v1/me", user), "$.id"));
    }
}
