
const express = require('express');
const serverless = require('serverless-http');
const { createClient } = require('@supabase/supabase-js');

const app = express();
const router = express.Router();

app.use(express.json());

const url = process.env.SUPABASE_URL;
const key = process.env.SUPABASE_SECRET_KEY;

const supabase = url && key ? createClient(url, key) : null;

// Verificar conexión
function verificarConexion(res) {
  if (!supabase) {
    res.status(500).json({
      error: 'Faltan SUPABASE_URL y SUPABASE_SECRET_KEY'
    });
    return false;
  }
  return true;
}

// Validar errores de Supabase
function responderError(res, error) {
  if (error.code === '23505') {
    return res.status(409).json({ error: 'El registro ya existe' });
  }

  if (error.code === '23503') {
    return res.status(409).json({
      error: 'No se puede realizar la operación porque existen registros relacionados'
    });
  }

  return res.status(500).json({ error: error.message });
}

// 1. COMPROBAR ESTADO DE LA API
router.get('/health', (req, res) => {
  res.json({
    status: 'ok',
    base_de_datos_configurada: Boolean(supabase)
  });
});

// 2. CATEGORÍAS
router.get('/categorias', async (req, res) => {
  if (!verificarConexion(res)) return;

  const { data, error } = await supabase
    .from('categorias')
    .select('*')
    .order('id');

  if (error) return responderError(res, error);

  res.json(data);
});

// 3. AUTORES
router.get('/autores', async (req, res) => {
  if (!verificarConexion(res)) return;

  const { data, error } = await supabase
    .from('autores')
    .select('*')
    .order('id');

  if (error) return responderError(res, error);

  res.json(data);
});

// 4. SOCIOS
router.get('/socios', async (req, res) => {
  if (!verificarConexion(res)) return;

  const { data, error } = await supabase
    .from('socios')
    .select('*')
    .order('id');

  if (error) return responderError(res, error);

  res.json(data);
});

// 5. CONSULTAR TODOS LOS LIBROS
router.get('/libros', async (req, res) => {
  if (!verificarConexion(res)) return;

  let consulta = supabase
    .from('libros')
    .select('*')
    .order('id');

  if (req.query.categoria_id) {
    const categoriaId = Number(req.query.categoria_id);

    if (!Number.isInteger(categoriaId) || categoriaId <= 0) {
      return res.status(400).json({
        error: 'El categoria_id debe ser un número entero positivo'
      });
    }

    consulta = consulta.eq('categoria_id', categoriaId);
  }

  const { data, error } = await consulta;

  if (error) return responderError(res, error);

  res.json(data);
});

// 6. CONSULTAR UN LIBRO POR ID
router.get('/libros/:id', async (req, res) => {
  if (!verificarConexion(res)) return;

  const id = Number(req.params.id);

  if (!Number.isInteger(id) || id <= 0) {
    return res.status(400).json({ error: 'ID inválido' });
  }

  const { data, error } = await supabase
    .from('libros')
    .select('*')
    .eq('id', id)
    .maybeSingle();

  if (error) return responderError(res, error);

  if (!data) {
    return res.status(404).json({ error: 'Libro no encontrado' });
  }

  res.json(data);
});

// 7. REGISTRAR UN LIBRO
router.post('/libros', async (req, res) => {
  if (!verificarConexion(res)) return;

  const {
    titulo,
    isbn,
    anio_publicacion,
    ejemplares_disponibles,
    categoria_id,
    autor_id
  } = req.body;

  if (
    !titulo ||
    !isbn ||
    anio_publicacion === undefined ||
    ejemplares_disponibles === undefined ||
    categoria_id === undefined ||
    autor_id === undefined
  ) {
    return res.status(400).json({
      error: 'Todos los campos del libro son obligatorios'
    });
  }

  if (
    !Number.isInteger(Number(anio_publicacion)) ||
    !Number.isInteger(Number(ejemplares_disponibles)) ||
    Number(ejemplares_disponibles) < 0 ||
    !Number.isInteger(Number(categoria_id)) ||
    !Number.isInteger(Number(autor_id))
  ) {
    return res.status(400).json({
      error: 'Revisa el año, los ejemplares, la categoría y el autor'
    });
  }

  const { data, error } = await supabase
    .from('libros')
    .insert([{
      titulo,
      isbn,
      anio_publicacion: Number(anio_publicacion),
      ejemplares_disponibles: Number(ejemplares_disponibles),
      categoria_id: Number(categoria_id),
      autor_id: Number(autor_id)
    }])
    .select()
    .single();

  if (error) return responderError(res, error);

  res.status(201).json({
    mensaje: 'Libro registrado correctamente',
    libro: data
  });
});

// 8. ACTUALIZAR UN LIBRO
router.put('/libros/:id', async (req, res) => {
  if (!verificarConexion(res)) return;

  const id = Number(req.params.id);

  if (!Number.isInteger(id) || id <= 0) {
    return res.status(400).json({ error: 'ID inválido' });
  }

  const camposPermitidos = [
    'titulo',
    'isbn',
    'anio_publicacion',
    'ejemplares_disponibles',
    'categoria_id',
    'autor_id'
  ];

  const cambios = {};

  for (const campo of camposPermitidos) {
    if (req.body[campo] !== undefined) {
      cambios[campo] = req.body[campo];
    }
  }

  if (Object.keys(cambios).length === 0) {
    return res.status(400).json({
      error: 'Debes enviar al menos un campo para actualizar'
    });
  }

  if (
    (cambios.titulo !== undefined && !cambios.titulo) ||
    (cambios.isbn !== undefined && !cambios.isbn) ||
    (cambios.anio_publicacion !== undefined &&
      !Number.isInteger(Number(cambios.anio_publicacion))) ||
    (cambios.ejemplares_disponibles !== undefined &&
      (!Number.isInteger(Number(cambios.ejemplares_disponibles)) ||
       Number(cambios.ejemplares_disponibles) < 0)) ||
    (cambios.categoria_id !== undefined &&
      (!Number.isInteger(Number(cambios.categoria_id)) ||
       Number(cambios.categoria_id) <= 0)) ||
    (cambios.autor_id !== undefined &&
      (!Number.isInteger(Number(cambios.autor_id)) ||
       Number(cambios.autor_id) <= 0))
  ) {
    return res.status(400).json({
      error: 'Los datos enviados no son válidos'
    });
  }

  for (const campo of [
    'anio_publicacion',
    'ejemplares_disponibles',
    'categoria_id',
    'autor_id'
  ]) {
    if (cambios[campo] !== undefined) {
      cambios[campo] = Number(cambios[campo]);
    }
  }

  const { data, error } = await supabase
    .from('libros')
    .update(cambios)
    .eq('id', id)
    .select()
    .maybeSingle();

  if (error) return responderError(res, error);

  if (!data) {
    return res.status(404).json({ error: 'Libro no encontrado' });
  }

  res.json({
    mensaje: 'Libro actualizado correctamente',
    libro: data
  });
});

// 9. ELIMINAR UN LIBRO
router.delete('/libros/:id', async (req, res) => {
  if (!verificarConexion(res)) return;

  const id = Number(req.params.id);

  if (!Number.isInteger(id) || id <= 0) {
    return res.status(400).json({ error: 'ID inválido' });
  }

  const { data, error } = await supabase
    .from('libros')
    .delete()
    .eq('id', id)
    .select()
    .maybeSingle();

  if (error) return responderError(res, error);

  if (!data) {
    return res.status(404).json({ error: 'Libro no encontrado' });
  }

  res.json({ mensaje: 'Libro eliminado correctamente' });
});

// 10. CONSULTAR PRÉSTAMOS
router.get('/prestamos', async (req, res) => {
  if (!verificarConexion(res)) return;

  const { data, error } = await supabase
    .from('prestamos')
    .select('*')
    .order('id');

  if (error) return responderError(res, error);

  res.json(data);
});

// 11. REGISTRAR UN PRÉSTAMO
router.post('/prestamos', async (req, res) => {
  if (!verificarConexion(res)) return;

  const { libro_id, socio_id } = req.body;

  if (
    !Number.isInteger(Number(libro_id)) ||
    Number(libro_id) <= 0 ||
    !Number.isInteger(Number(socio_id)) ||
    Number(socio_id) <= 0
  ) {
    return res.status(400).json({
      error: 'Debes enviar un libro_id y un socio_id válidos'
    });
  }

  const { data: libro, error: errorLibro } = await supabase
    .from('libros')
    .select('*')
    .eq('id', Number(libro_id))
    .maybeSingle();

  if (errorLibro) return responderError(res, errorLibro);

  if (!libro) {
    return res.status(404).json({ error: 'Libro no encontrado' });
  }

  if (libro.ejemplares_disponibles <= 0) {
    return res.status(409).json({
      error: 'No hay ejemplares disponibles para prestar'
    });
  }

  const { data: socio, error: errorSocio } = await supabase
    .from('socios')
    .select('id')
    .eq('id', Number(socio_id))
    .maybeSingle();

  if (errorSocio) return responderError(res, errorSocio);

  if (!socio) {
    return res.status(404).json({ error: 'Socio no encontrado' });
  }

  const { data: prestamo, error: errorPrestamo } = await supabase
    .from('prestamos')
    .insert([{
      libro_id: Number(libro_id),
      socio_id: Number(socio_id),
      fecha_prestamo: new Date().toISOString().slice(0, 10),
      fecha_devolucion: null,
      estado: 'activo'
    }])
    .select()
    .single();

  if (errorPrestamo) return responderError(res, errorPrestamo);

  const { error: errorActualizacion } = await supabase
    .from('libros')
    .update({
      ejemplares_disponibles: libro.ejemplares_disponibles - 1
    })
    .eq('id', Number(libro_id));

  if (errorActualizacion) {
    await supabase.from('prestamos').delete().eq('id', prestamo.id);
    return responderError(res, errorActualizacion);
  }

  res.status(201).json({
    mensaje: 'Préstamo registrado correctamente',
    prestamo
  });
});

// 12. DEVOLVER UN PRÉSTAMO
router.put('/prestamos/:id/devolver', async (req, res) => {
  if (!verificarConexion(res)) return;

  const id = Number(req.params.id);

  if (!Number.isInteger(id) || id <= 0) {
    return res.status(400).json({ error: 'ID inválido' });
  }

  const { data: prestamo, error } = await supabase
    .from('prestamos')
    .select('*')
    .eq('id', id)
    .maybeSingle();

  if (error) return responderError(res, error);

  if (!prestamo) {
    return res.status(404).json({ error: 'Préstamo no encontrado' });
  }

  if (prestamo.estado === 'devuelto') {
    return res.status(409).json({
      error: 'Este préstamo ya fue devuelto'
    });
  }

  const { data: libro, error: errorLibro } = await supabase
    .from('libros')
    .select('ejemplares_disponibles')
    .eq('id', prestamo.libro_id)
    .maybeSingle();

  if (errorLibro) return responderError(res, errorLibro);

  if (!libro) {
    return res.status(404).json({ error: 'Libro asociado no encontrado' });
  }

  const { data: actualizado, error: errorDevolucion } = await supabase
    .from('prestamos')
    .update({
      estado: 'devuelto',
      fecha_devolucion: new Date().toISOString().slice(0, 10)
    })
    .eq('id', id)
    .eq('estado', 'activo')
    .select()
    .maybeSingle();

  if (errorDevolucion) return responderError(res, errorDevolucion);

  if (!actualizado) {
    return res.status(409).json({
      error: 'El préstamo ya no está activo'
    });
  }

  const { error: errorStock } = await supabase
    .from('libros')
    .update({
      ejemplares_disponibles: libro.ejemplares_disponibles + 1
    })
    .eq('id', prestamo.libro_id);

  if (errorStock) {
    await supabase
      .from('prestamos')
      .update({
        estado: 'activo',
        fecha_devolucion: null
      })
      .eq('id', id);

    return responderError(res, errorStock);
  }

  res.json({
    mensaje: 'Préstamo devuelto correctamente',
    prestamo: actualizado
  });
});

// RUTAS DE LA API
app.use('/api/', router);

// RUTA NO ENCONTRADA
app.use((req, res) => {
  res.status(404).json({ error: 'Ruta no encontrada' });
});

exports.handler = serverless(app);
