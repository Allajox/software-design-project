import { Component } from '@angular/core';

/**
 * Lo que ve quien puede entrar al menú (menu.ver) pero no tiene permiso para ninguna de sus opciones: el menú lateral
 * le aparece vacío y aquí se le explica por qué. Si más adelante se le da algún permiso, vuelve a entrar y ve sus opciones.
 */
@Component({
  selector: 'app-sin-opciones',
  template: `
    <section class="pagina">
      <div class="caja">
        <h1>Su cuenta no tiene opciones disponibles</h1>
        <p>
          Puede entrar al menú, pero todavía no tiene permiso para abrir ninguna pantalla. Pida a una persona
          administradora que le asigne los permisos que necesita y vuelva a iniciar sesión.
        </p>
      </div>
    </section>
  `,
  styles: `
    .caja { max-width: 560px; margin: 1.5rem auto 0; padding: 2.2rem 1.5rem; text-align: center; background: #fff; border: 1px solid var(--borde); border-radius: 12px; }
    h1 { margin: 0 0 0.6rem; font-size: 1.3rem; color: var(--azul); }
    p { margin: 0 auto; max-width: 440px; color: var(--gris); line-height: 1.5; }
  `,
})
export class SinOpcionesComponent {}
