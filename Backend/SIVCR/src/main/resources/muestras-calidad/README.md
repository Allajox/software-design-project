# Muestras de calidad para la ingesta (DATOS SINTÉTICOS)

Archivos inventados para comprobar que la ingesta clasifica bien cada fila como **VALIDO**, **INCOMPLETO** o
**CORRUPTO**. Imitan las columnas de COSEVI, pero ninguna fila es real: no usar para análisis.

Cada archivo trae una última columna, `Caso de prueba`, que dice qué se espera de la fila y por qué. Los perfiles
ignoran esa columna, así que no afecta la carga.

## Archivos y resultado esperado

Todos se cargan con la fuente **COSEVI**; la ingesta elige el perfil por los encabezados.

| Archivo | Perfil | Válidos | Incompletos | Corruptos | Resultado de la carga |
| --- | --- | --- | --- | --- | --- |
| `COSEVI-siniestros-calidad.csv` | `cosevi-siniestros` | 4 | 9 | 17 | PARCIAL |
| `COSEVI-siniestros-calidad.xlsx` | `cosevi-siniestros` | 4 | 9 | 16 | PARCIAL |
| `COSEVI-personas-calidad.csv` | `cosevi-personas` | 3 | 8 | 13 | PARCIAL |
| `COSEVI-siniestros-todo-corrupto.csv` | `cosevi-siniestros` | 0 | 0 | 3 | FALLIDA (ninguna fila guardada) |

Se guardan las filas VALIDO e INCOMPLETO; las CORRUPTO solo se cuentan y aparecen en el reporte de calidad.

## Qué cubren

**INCOMPLETO**: falta un campo obligatorio o viene como «Desconocido», «Desconocida», «Ignorado» o «Ignorada».

- Siniestros: clase de accidente, año, hora, provincia, cantón, distrito, día, mes, y una fila con varios a la vez.
- Personas: rol, tipo de lesión («Lesión Ignorada»), año, provincia, cantón, distrito, día y mes.

**CORRUPTO**: un valor que no se puede interpretar.

- Siniestros: clase no reconocida, año con letra O, año fuera de rango o con decimales, hora fuera de rango o con
  formato no reconocido, hora y franja que no coinciden, provincia inexistente, kilómetro negativo o no numérico,
  clima o calzada no reconocidos (aunque sean opcionales), día y mes no reconocidos, cantón de más de 80 caracteres,
  y una fila con menos columnas que el encabezado (solo en el CSV).
- Personas: edad fuera de rango, negativa, con decimales o en letras; rol, lesión o sexo no reconocidos; año fuera
  de rango; provincia inexistente; mes 13; día no reconocido; y una fila con menos columnas que el encabezado.
- En ambos, una fila con un dato corrupto y otro faltante, para mostrar que CORRUPTO pesa más que INCOMPLETO.

**VALIDO** de control: además de la fila de referencia, filas con «Desconocido» en campos opcionales (clima,
calzada, edad, sexo), kilómetro «Cantonal» y kilómetro con coma decimal, que no deben restar calidad.

## Notas

- El Excel tiene las mismas filas que el CSV de siniestros, menos la malformada: en Excel una fila con celdas de
  menos no se distingue de una con celdas vacías. La última columna está coloreada según el resultado esperado.
- Un mismo archivo solo se puede cargar una vez (la ingesta compara el SHA-256). Si se cargan el CSV y el Excel de
  siniestros, sus filas válidas e incompletas quedan dos veces en la base: úsenlos sobre una base de prueba.
- Los resultados esperados se verificaron con una copia en Python de las reglas de `DataValidator` y los perfiles
  YAML del proyecto, no con el backend en ejecución. Esa copia reproduce los resultados documentados de
  `src/test/resources/muestras`.
