# Publicar la demo, gratis y sin Terminal

No hay que pagar ni crear claves. Sí hacen falta dos cuentas gratuitas, GitHub y Cloudflare, porque el enunciado pide repositorio y URL en vivo. Usa tu correo de trabajo. Si en algún paso te piden tarjeta, para ahí.

## 1. GitHub (guarda el código)
1. En github.com, "Sign up" y confirma el correo.
2. Arriba a la derecha, "+" y "New repository". Nombre: `ask-fern`. Marca **Private**. "Create repository".
3. Descomprime `ask-fern.zip` y abre la carpeta.
4. En GitHub, pulsa "uploading an existing file".
5. Arrastra **lo que hay dentro** de la carpeta (no la carpeta ni el zip).
6. "Commit changes". Comprueba que `wrangler.jsonc` se ve en la primera pantalla del repositorio.

## 2. Cloudflare (pone la web en internet, con la IA incluida)
1. Crea una cuenta en dash.cloudflare.com y quédate en el plan Free.
2. "Workers & Pages" > "Create application" > "Import a repository".
3. Conecta GitHub y da acceso **solo** al repositorio `ask-fern`.
4. El nombre del proyecto tiene que ser `ask-fern`. "Save and Deploy".
5. Abre la dirección acabada en `workers.dev` y haz una pregunta, por ejemplo "I start next week. What should I do first?".

## 3. Las evals
1. Abre tu dirección con `/eval.html` al final y pulsa "Run". Son 96 llamadas; deja la pestaña abierta.
2. Descarga los tres archivos al terminar, porque no se guardan en ningún sitio.
3. Puntúa `grade-blind.csv` antes de abrir el archivo de la clave.
4. Cuando ya no las necesites, en GitHub abre `wrangler.jsonc`, pulsa el lápiz, cambia `"EVAL_ENABLED": "true"` a `"false"` y "Commit changes". La web se actualiza sola.

## 4. Privacidad
- El repositorio privado solo lo ves tú. Para que lo revisen, invita a tu evaluador desde "Settings" > "Collaborators".
- La web la puede abrir quien tenga el enlace (no sale en buscadores y tiene límites de uso).
- Para cerrarla: en Cloudflare, "Settings" > "Domains & Routes" > "Enable Cloudflare Access". Si te pide tarjeta, sáltate este paso.

## Si algo falla
Mándame una captura del error. Si la web contesta siempre que no está segura o que no está disponible, puede ser el modelo: se cambia en la línea `MODEL` de `wrangler.jsonc`, pero antes déjame ver el error.
