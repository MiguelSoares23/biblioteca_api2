const express = require('express');
const Database = require('better-sqlite3');

const app = express();
const port = 3000;

app.use(express.json());

// Banco SQLite
const db = new Database('database.db');

/* =========================
   CRIA TABELAS
========================= */

db.prepare(`
CREATE TABLE IF NOT EXISTS users (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    username TEXT UNIQUE,
    password TEXT
)
`).run();

db.prepare(`
CREATE TABLE IF NOT EXISTS livros (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    nome TEXT,
    categoria TEXT,
    autor TEXT,
    user_id INTEGER,
    FOREIGN KEY(user_id) REFERENCES users(id)
)
`).run();

/* =========================
   LOGIN / USUÁRIOS
========================= */

let usuarioLogado = null;

// registrar usuário
app.post('/register', (req, res) => {
    const { username, password } = req.body;

    try {
        const stmt = db.prepare(
            'INSERT INTO users (username, password) VALUES (?, ?)'
        );
        const info = stmt.run(username, password);

        res.status(201).json({ id: info.lastInsertRowid, username });
    } catch (err) {
        res.status(400).json({ error: 'Usuário já existe ou erro ao criar' });
    }
});

// login simples
app.post('/login', (req, res) => {
    const { username, password } = req.body;

    const user = db.prepare(
        'SELECT * FROM users WHERE username = ? AND password = ?'
    ).get(username, password);

    if (user) {

    usuarioLogado = user.id;

    res.json({
    message: 'Login bem-sucedido',
    id: user.id,
    usuario: user.username
});

    } else {

        res.status(401).json({
        error: 'Usuário ou senha inválidos'
    });

    }
});

/* =========================
   CRUD LIVROS
========================= */

// GET todos livros
app.get('/livros', (req, res) => {

    if (!usuarioLogado) {
        return res.status(401).json({
            error: "Faça login primeiro."
        });
    }

    const livros = db.prepare(`
        SELECT * FROM livros
        WHERE user_id = ?
    `).all(usuarioLogado);

    res.json(livros);

});

// GET por id
app.get('/livros/:id', (req, res) => {

    if (!usuarioLogado) {
        return res.status(401).json({
            error: "Faça login primeiro."
        });
    }

    const id = parseInt(req.params.id);

    const livro = db.prepare(`
        SELECT * FROM livros
        WHERE id = ?
        AND user_id = ?
    `).get(id, usuarioLogado);

    if (livro) {
        res.json(livro);
    } else {
        res.status(404).json({
            error: "Livro não encontrado"
        });
    }

});

// POST criar livro
app.post('/livros', (req, res) => {

    if (!usuarioLogado) {
        return res.status(401).json({
            error: "Faça login primeiro."
        });
    }

    const { nome, categoria, autor } = req.body;

    const stmt = db.prepare(`
        INSERT INTO livros
        (nome, categoria, autor, user_id)
        VALUES (?, ?, ?, ?)
    `);

    const info = stmt.run(
        nome,
        categoria,
        autor,
        usuarioLogado
    );

    res.status(201).json({
        id: info.lastInsertRowid,
        nome,
        categoria,
        autor
    });

});

// PUT atualizar livro
app.put('/livros/:id', (req, res) => {

    if (!usuarioLogado) {
        return res.status(401).json({
            error: "Faça login primeiro."
        });
    }

    const id = parseInt(req.params.id);
    const { nome, categoria, autor } = req.body;

    const livro = db.prepare(`
        SELECT * FROM livros
        WHERE id = ?
        AND user_id = ?
    `).get(id, usuarioLogado);

    if (!livro) {
        return res.status(404).json({
            error: "Livro não encontrado"
        });
    }

    db.prepare(`
        UPDATE livros
        SET nome = ?, categoria = ?, autor = ?
        WHERE id = ?
        AND user_id = ?
    `).run(
        nome || livro.nome,
        categoria || livro.categoria,
        autor || livro.autor,
        id,
        usuarioLogado
    );

    const atualizado = db.prepare(`
        SELECT * FROM livros
        WHERE id = ?
        AND user_id = ?
    `).get(id, usuarioLogado);

    res.json(atualizado);

});

// DELETE livro
app.delete('/livros/:id', (req, res) => {

    if (!usuarioLogado) {
        return res.status(401).json({
            error: "Faça login primeiro."
        });
    }

    const id = parseInt(req.params.id);

    const livro = db.prepare(`
        SELECT * FROM livros
        WHERE id = ?
        AND user_id = ?
    `).get(id, usuarioLogado);

    if (!livro) {
        return res.status(404).json({
            error: "Livro não encontrado"
        });
    }

    db.prepare(`
        DELETE FROM livros
        WHERE id = ?
        AND user_id = ?
    `).run(id, usuarioLogado);

    res.json({
        message: "Livro deletado com sucesso",
        livro
    });

});

/* =========================
   START SERVER
========================= */

app.listen(port, () => {
    console.log(`Servidor rodando: http://localhost:${port}`);
});