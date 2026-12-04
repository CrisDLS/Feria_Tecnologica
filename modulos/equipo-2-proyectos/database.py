"""Acceso a SQLite y reglas de persistencia para FeriaTech."""
import sqlite3
from pathlib import Path
from datetime import date

DB_PATH = Path(__file__).with_name('feriatech.db')
STATUSES = ('Activo', 'Pendiente', 'Cancelado', 'Baja')
DEMO_CATEGORIES = ['Desarrollo de software', 'Inteligencia artificial', 'Internet de las cosas', 'Innovación y sostenibilidad']
PEOPLE = ['Ana López', 'Diego Ramírez', 'María Torres', 'Luis Vega', 'Sofía Cruz', 'Jorge Luna', 'Valeria Gómez', 'Emilio Castillo']
DEMO = [
('FT-2026-001','EcoRiego inteligente','Innovación y sostenibilidad','Activo','2026-11-18','Sistema de riego automatizado que mide la humedad del suelo y optimiza el consumo de agua.','Mtra. Laura Méndez',['Ana López','Diego Ramírez']),
('FT-2026-002','Aula accesible','Desarrollo de software','Pendiente','2026-11-20','Aplicación móvil de apoyo a la navegación accesible dentro del campus.','Ing. Carlos Ruiz',['María Torres','Luis Vega','Sofía Cruz']),
('FT-2026-003','Clasificador de residuos','Inteligencia artificial','Activo','2026-11-22','Prototipo con visión artificial para ayudar a separar residuos reciclables.','Dra. Elena Soto',['Jorge Luna','Ana López']),
('FT-2026-004','Estación meteorológica IoT','Internet de las cosas','Activo','2026-11-24','Red de sensores de bajo costo que transmite datos ambientales en tiempo real.','Mtro. Pablo Ortiz',['Diego Ramírez','Sofía Cruz']),
('FT-2026-005','Laboratorio virtual','Desarrollo de software','Cancelado','2026-11-25','Entorno web para realizar prácticas introductorias de electrónica.','Mtra. Laura Méndez',['Luis Vega']),
('FT-2026-006','Alerta de inundaciones','Innovación y sostenibilidad','Pendiente','2026-11-27','Sensores comunitarios con avisos tempranos para zonas de riesgo.','Ing. Carlos Ruiz',['María Torres','Jorge Luna'])]

def connect():
    db = sqlite3.connect(DB_PATH)
    db.row_factory = sqlite3.Row
    db.execute('PRAGMA foreign_keys = ON')
    return db

def init_db():
    with connect() as db:
        db.executescript('''
        CREATE TABLE IF NOT EXISTS categories(id INTEGER PRIMARY KEY, name TEXT NOT NULL COLLATE NOCASE UNIQUE);
        CREATE TABLE IF NOT EXISTS projects(id TEXT PRIMARY KEY, name TEXT NOT NULL, category_id INTEGER NOT NULL REFERENCES categories(id), status TEXT NOT NULL CHECK(status IN ('Activo','Pendiente','Cancelado','Baja')), date TEXT NOT NULL, description TEXT NOT NULL, advisor TEXT NOT NULL DEFAULT '', is_deleted INTEGER NOT NULL DEFAULT 0 CHECK(is_deleted IN (0,1)));
        CREATE TABLE IF NOT EXISTS participants(id INTEGER PRIMARY KEY, name TEXT NOT NULL UNIQUE);
        CREATE TABLE IF NOT EXISTS project_participants(project_id TEXT NOT NULL REFERENCES projects(id) ON DELETE CASCADE, participant_id INTEGER NOT NULL REFERENCES participants(id), PRIMARY KEY(project_id,participant_id));
        ''')

def seed_demo(reset=False):
    init_db()
    with connect() as db:
        if reset:
            db.execute('DELETE FROM project_participants'); db.execute('DELETE FROM projects'); db.execute('DELETE FROM categories')
        if db.execute('SELECT COUNT(*) FROM categories').fetchone()[0] == 0:
            db.executemany('INSERT OR IGNORE INTO categories(name) VALUES(?)', [(c,) for c in DEMO_CATEGORIES])
        if db.execute('SELECT COUNT(*) FROM participants').fetchone()[0] == 0:
            db.executemany('INSERT OR IGNORE INTO participants(name) VALUES(?)', [(p,) for p in PEOPLE])
        if db.execute('SELECT COUNT(*) FROM projects').fetchone()[0] == 0:
            for pid,name,cat,status,dt,desc,advisor,people in DEMO:
                cid=db.execute('SELECT id FROM categories WHERE name=?',(cat,)).fetchone()[0]
                db.execute('INSERT INTO projects VALUES(?,?,?,?,?,?,?,0)',(pid,name,cid,status,dt,desc,advisor))
                for person in people:
                    db.execute('INSERT INTO project_participants SELECT ?,id FROM participants WHERE name=?',(pid,person))

def _project(row, db):
    if not row: return None
    result=dict(row)
    result['category']=result.pop('category_name')
    result.pop('category_id',None); result.pop('is_deleted',None)
    result['participants']=[r['name'] for r in db.execute('SELECT p.name FROM participants p JOIN project_participants pp ON pp.participant_id=p.id WHERE pp.project_id=? ORDER BY p.name',(result['id'],))]
    return result

SELECT='SELECT p.*,c.name AS category_name FROM projects p JOIN categories c ON c.id=p.category_id'
def list_projects(q='', status='Todos'):
    with connect() as db:
        sql=SELECT+' WHERE p.is_deleted=0'; args=[]
        if status!='Todos': sql+=' AND p.status=?'; args.append(status)
        if q: sql+=' AND (p.name LIKE ? OR p.id LIKE ? OR c.name LIKE ? OR p.advisor LIKE ?)'; args += [f'%{q}%']*4
        sql+=' ORDER BY p.date DESC,p.id DESC'
        return [_project(r,db) for r in db.execute(sql,args)]

def get_project(pid):
    with connect() as db: return _project(db.execute(SELECT+' WHERE p.id=?',(pid,)).fetchone(),db)

def _validate(data, creating=False):
    name=str(data.get('name','')).strip(); description=str(data.get('description','')).strip(); category=str(data.get('category','')).strip(); status=data.get('status','Pendiente')
    if not name or len(name)>90 or not description or len(description)>700: raise ValueError('Nombre y descripción son obligatorios y deben respetar sus límites de longitud.')
    if not category: raise ValueError('Selecciona una categoría válida.')
    if status not in STATUSES[:-1]: raise ValueError('Estado no válido.')
    return name,category,status,description,str(data.get('advisor','')).strip()

def create_project(data):
    name,cat,status,desc,advisor=_validate(data)
    with connect() as db:
        c=db.execute('SELECT id FROM categories WHERE name=?',(cat,)).fetchone()
        if not c: raise ValueError('La categoría seleccionada no existe.')
        nums=[int(r[0].split('-')[-1]) for r in db.execute("SELECT id FROM projects WHERE id LIKE 'FT-2026-%'")]
        pid=f'FT-2026-{max(nums,default=0)+1:03d}'
        db.execute('INSERT INTO projects VALUES(?,?,?,?,?,?,?,0)',(pid,name,c['id'],status,date.today().isoformat(),desc,advisor))
    return get_project(pid)

def update_project(pid,data):
    name,cat,status,desc,advisor=_validate(data)
    with connect() as db:
        c=db.execute('SELECT id FROM categories WHERE name=?',(cat,)).fetchone()
        if not c: raise ValueError('La categoría seleccionada no existe.')
        cur=db.execute('UPDATE projects SET name=?,category_id=?,status=?,description=?,advisor=? WHERE id=? AND is_deleted=0',(name,c['id'],status,desc,advisor,pid))
        if not cur.rowcount: return None
    return get_project(pid)

def set_participants(pid,names):
    with connect() as db:
        if not db.execute('SELECT 1 FROM projects WHERE id=? AND is_deleted=0',(pid,)).fetchone(): return None
        db.execute('DELETE FROM project_participants WHERE project_id=?',(pid,))
        for name in dict.fromkeys(names):
            row=db.execute('SELECT id FROM participants WHERE name=?',(name,)).fetchone()
            if row: db.execute('INSERT INTO project_participants VALUES(?,?)',(pid,row['id']))
    return get_project(pid)

def mark_project_inactive(pid):
    with connect() as db: cur=db.execute("UPDATE projects SET status='Baja' WHERE id=? AND is_deleted=0",(pid,))
    return get_project(pid) if cur.rowcount else None

def list_categories():
    with connect() as db: return [dict(r) for r in db.execute('SELECT id,name FROM categories ORDER BY name COLLATE NOCASE')]

def list_people():
    with connect() as db: return [r['name'] for r in db.execute('SELECT name FROM participants ORDER BY name COLLATE NOCASE')]

def add_category(name):
    name=str(name).strip()
    if not name or len(name)>60: raise ValueError('El nombre de categoría es obligatorio (máximo 60 caracteres).')
    with connect() as db:
        try: cur=db.execute('INSERT INTO categories(name) VALUES(?)',(name,))
        except sqlite3.IntegrityError: raise ValueError('Esa categoría ya existe.')
        return dict(db.execute('SELECT id,name FROM categories WHERE id=?',(cur.lastrowid,)).fetchone())

def delete_category(cid):
    with connect() as db:
        if db.execute('SELECT 1 FROM projects WHERE category_id=? AND is_deleted=0',(cid,)).fetchone(): raise ValueError('Reasigna primero los proyectos de esta categoría.')
        cur=db.execute('DELETE FROM categories WHERE id=?',(cid,)); return cur.rowcount>0

def get_report():
    with connect() as db:
        projects=list_projects()
        categories=[dict(r) for r in db.execute('SELECT c.name AS category,COUNT(p.id) AS count FROM categories c LEFT JOIN projects p ON p.category_id=c.id AND p.is_deleted=0 GROUP BY c.id ORDER BY c.name')]
        statuses={s:sum(p['status']==s for p in projects) for s in STATUSES}
        return {'total':len(projects),'statuses':statuses,'categories':categories,'participations':sum(len(p['participants']) for p in projects)}
