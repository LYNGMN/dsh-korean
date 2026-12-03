# Escritura en coreano

Añade la habilidad `korean-natural-writing` a la lista de habilidades de DSH. Redacta y pule textos en coreano para lectores, como entradas de blog, documentos de trabajo, publicaciones en redes y correos. Conserva el sentido y el tono del original y solo recorta la traducción literal, el relleno y las estructuras repetidas.

No es un complemento oficial de DeepSeek.

## Cómo se usa

1. Al instalar el kit con `./install.sh` este complemento se añade y se activa. Cierra DSH por completo (⌘Q) y vuelve a abrirlo; la habilidad aparecerá en la lista.
2. Pide en el chat, por ejemplo, «haz que este texto suene natural» o «quita la traducción literal», y el agente leerá y seguirá la habilidad.
3. Para llamarla directamente, escribe `/korean-natural-writing` en el cuadro de entrada y adjunta el texto o archivo.
4. Recibirás solo el texto pulido, sin comentarios. Pide las razones o una comparación antes/después si las quieres.

## Qué hace

| Función | Qué hace | Dónde |
|---|---|---|
| Redactar | Confirma tema, lector y tono; si no se indica, usa un coreano cortés y sencillo. | Petición en el chat, `/korean-natural-writing` |
| Pulir | Mantiene hechos, cifras, fechas, nombres propios, enlaces, citas y código, y corrige sintagmas nominales largos, pasivas dobles, conclusiones hechas y adverbios calcados del inglés. Deshace los cambios que alteran el sentido. | Texto pegado, texto indicado en el chat, un archivo |
| Ejemplos y casos | Lee los ejemplos (`references/examples.md`) y casos de comprobación (`references/validation-cases.md`) incluidos cuando hay dudas. | Dentro de la habilidad |
| Tu copia primero | Si tienes una habilidad con el mismo nombre en `~/.dsh/skills` o `~/.agents/skills`, DSH usa la tuya y esta copia no se registra. Las habilidades de `.dsh/skills` o `.agents/skills` de un espacio de trabajo ya tienen prioridad en DSH. | Al iniciar DSH |

## Limitaciones

- **Cantidad y tamaño**: Una habilidad (un cuerpo de 49 líneas y tres archivos de referencia). Al llamarla, ese texto entra en el contexto de la conversación.
- **Límites de llamadas**: El complemento no envía solicitudes. La redacción la hace el modelo elegido en DSH, así que se aplican sus límites.
- **Inicio de sesión y permisos**: El complemento no los necesita. Llamar a un modelo requiere iniciar sesión en DSH o una clave de API. Editar archivos pasa por la aprobación de escritura de DSH.
- **Actualidad de los datos**: Las pautas se escribieron a partir de material revisado el 2026-09-16. No siguen por sí solas los cambios en la ortografía o los diccionarios coreanos.
- **No compatible**: No determina si un texto lo escribió una persona ni garantiza superar detectores de IA. No se aplica sola a revisiones solo ortográficas, preguntas generales o cambios de código. No incluye el modo de precisión de varias pasadas para textos largos. Solo trata textos en coreano.
- **Estado del servicio**: Depende del registro de habilidades de DSH (`skills`), comprobado en DSH 0.2.2-rc.5. Si DSH cambia esa función, la habilidad puede no aparecer y el registro de DSH mostrará un aviso `[dsh-korean-writing]`.
- **Costo**: El complemento es gratuito. El uso del modelo sigue la tarifa del modelo que uses en DSH.
- **Privacidad y almacenamiento**: El complemento no guarda ni envía nada. El texto que pides pulir va al modelo de DSH como el resto de la conversación. Con textos sensibles, revisa antes la política de datos del proveedor del modelo.
- **Región e idioma**: Sin límites regionales. Solo para textos en coreano, y la habilidad está escrita en coreano. La tarjeta y esta página siguen el idioma de DSH (9 idiomas).
- **Red**: El complemento funciona sin conexión. DSH solo necesita internet para llamar al modelo.

## Desactivar o quitar

- Desactivar por ahora: apaga **Escritura en coreano** en la pantalla de complementos de DSH y reinicia DSH.
- Quitar: `./install.sh --remove`, o quítalo en la pantalla de complementos.
