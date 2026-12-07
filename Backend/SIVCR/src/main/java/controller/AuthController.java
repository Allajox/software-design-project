package controller;

import model.dto.AuthResponse;
import model.dto.LoginRequest;
import model.facades.UserFacade;
import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

/**
 * Inicio y cierre de sesión (HU 31). Solo POST /api/auth/login es público; el token que devuelve viaja luego como
 * "Authorization: Bearer ..." y TokenAuthenticationFilter lo convierte en el usuario autenticado. Delega en UserFacade.
 */
@RestController
@RequestMapping("/api/auth")
public class AuthController {

    private final UserFacade usuarios;

    public AuthController(UserFacade usuarios) {
        this.usuarios = usuarios;
    }

    @PostMapping("/login")
    public ResponseEntity<AuthResponse> login(@RequestBody LoginRequest peticion) {
        return ResponseEntity.ok()
                .header(HttpHeaders.CACHE_CONTROL, "no-store") // la respuesta lleva una credencial
                .body(usuarios.iniciarSesion(peticion.correo(), peticion.contrasena()));
    }

    /** Cierra la sesión del token con que se llama (las credenciales de la petición son ese token). */
    @PostMapping("/logout")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void logout(Authentication autenticacion) {
        if (autenticacion.getCredentials() instanceof String token) {
            usuarios.cerrarSesion(token);
        }
    }
}
