const express = require('express');
const path = require('path');
const cors = require('cors');
const mysql = require('mysql2');
const session = require('express-session');

const app = express();
const PORT = 3000; // Si el puerto 3000 está ocupado por tu otro proyecto, cambialo a 3001

// 1. Conexión a tu MySQL
const db = mysql.createConnection({
    host: 'localhost',
    user: 'root',      // Tu usuario de Workbench
    password: 'root',      // Tu contraseña de Workbench (si no tiene, dejalo vacío '')
    database: 'conociendo_mendoza'
});

db.connect((err) => {
    if (err) throw err;
    console.log(' Conectado con éxito a la base de datos MySQL');
});

// 2. Middlewares (Configuraciones)
app.use(cors());
app.use(express.json());
app.use(express.urlencoded({ extended: true })); // Para poder leer lo que escriben en el formulario

// Configuración para que el servidor recuerde la sesión
app.use(session({
    secret: 'clave_secreta_mendoza',
    resave: false,
    saveUninitialized: true
}));

// 3. Control de acceso al Inicio (Ruta Raíz)
app.get('/', (req, res) => {
    if (req.session.logueado) {
        // Si ya inició sesión correctamente, lo dejamos ver el mapa (index.html)
        res.sendFile(path.join(__dirname, 'public', 'index.html'));
    } else {
        // Si no inició sesión, lo mandamos sí o sí al login
        res.redirect('/login.html');
    }
});

// 4. Ruta que procesa el formulario de login
app.post('/auth', (req, res) => {
    const username = req.body.username;
    const password = req.body.password;

    if (username && password) {
        // Consultamos a la base de datos si existe ese usuario y contraseña
        db.query('SELECT * FROM usuarios WHERE username = ? AND password = ?', [username, password], (err, results) => {
            if (err) throw err;
            
            if (results.length > 0) {
                // ¡Usuario correcto! Creamos la sesión
                req.session.logueado = true;
                req.session.username = username;
                res.redirect('/'); // Lo mandamos a la ruta raíz (que ahora sí lo va a dejar pasar al index.html)
            } else {
                // Usuario incorrecto
                res.send('<h3>Usuario o contraseña incorrectos.</h3><a href="/login.html">Volver a intentar</a>');
            }
        });
    } else {
        res.send('Por favor ingresa todos los campos.');
    }
});
// Ruta para procesar el formulario de REGISTRO
app.post('/register', (req, res) => {
    const username = req.body.username;
    const password = req.body.password;

    if (username && password) {
        // Guardamos el nuevo usuario en la base de datos
        db.query('INSERT INTO usuarios (username, password) VALUES (?, ?)', [username, password], (err, results) => {
            if (err) {
                // Si el nombre de usuario ya existe en la BD, saltará este error por la regla UNIQUE
                if (err.code === 'ER_DUP_ENTRY') {
                    return res.send('<h3>El nombre de usuario ya está registrado.</h3><a href="/registro.html">Volver a intentar</a>');
                }
                throw err;
            }
            // Si todo salió bien, le avisamos y le damos el link para ir a loguearse
            res.send('<h3>¡Usuario registrado con éxito! 🎉</h3><a href="/login.html">Ir al Login para iniciar sesión</a>');
        });
    } else {
        res.send('Por favor completa todos los campos.');
    }
});

// 5. Servir los demás archivos estáticos (CSS, imágenes, otros HTML)
app.use(express.static('public'));

// Iniciar servidor
app.listen(PORT, () => {
    console.log(` Servidor corriendo en http://localhost:${PORT}`);
});
