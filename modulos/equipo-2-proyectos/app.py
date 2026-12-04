"""API y servidor web de FeriaTech."""
from flask import Flask, jsonify, request, render_template
from database import init_db, seed_demo, list_projects, get_project, create_project, update_project, set_participants, mark_project_inactive, list_categories, list_people, add_category, delete_category, get_report

app = Flask(__name__)

@app.get('/')
def home():
    return render_template('index.html')

@app.get('/api/projects')
def projects():
    return jsonify(list_projects(request.args.get('q', ''), request.args.get('status', 'Todos')))

@app.post('/api/projects')
def new_project():
    data = request.get_json() or {}
    try:
        return jsonify(create_project(data)), 201
    except ValueError as exc:
        return jsonify(error=str(exc)), 400

@app.get('/api/projects/<project_id>')
def project_detail(project_id):
    item = get_project(project_id)
    return (jsonify(item), 200) if item else (jsonify(error='Proyecto no encontrado'), 404)

@app.put('/api/projects/<project_id>')
def edit_project(project_id):
    try:
        item = update_project(project_id, request.get_json() or {})
        return (jsonify(item), 200) if item else (jsonify(error='Proyecto no encontrado'), 404)
    except ValueError as exc:
        return jsonify(error=str(exc)), 400

@app.put('/api/projects/<project_id>/participants')
def participants(project_id):
    data = request.get_json() or {}
    item = set_participants(project_id, data.get('participants', []))
    return (jsonify(item), 200) if item else (jsonify(error='Proyecto no encontrado'), 404)

@app.post('/api/projects/<project_id>/deactivate')
def deactivate(project_id):
    item = mark_project_inactive(project_id)
    return (jsonify(item), 200) if item else (jsonify(error='Proyecto no encontrado'), 404)

@app.get('/api/categories')
def categories():
    return jsonify(list_categories())

@app.get('/api/people')
def people():
    return jsonify(list_people())

@app.post('/api/categories')
def new_category():
    try:
        return jsonify(add_category((request.get_json() or {}).get('name', ''))), 201
    except ValueError as exc:
        return jsonify(error=str(exc)), 400

@app.delete('/api/categories/<int:category_id>')
def remove_category(category_id):
    try:
        return ('', 204) if delete_category(category_id) else (jsonify(error='Categoría no encontrada'), 404)
    except ValueError as exc:
        return jsonify(error=str(exc)), 409

@app.get('/api/reports')
def reports():
    return jsonify(get_report())

@app.post('/api/demo/reset')
def reset_demo():
    seed_demo(reset=True)
    return jsonify(ok=True)

if __name__ == '__main__':
    init_db()
    seed_demo()
    app.run(debug=True)
