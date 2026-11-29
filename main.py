from fastapi import FastAPI
from fastapi.staticfiles import StaticFiles
from pydantic import BaseModel
from pathlib import Path
import sqlite3,json,uuid
ROOT=Path(__file__).parent
app=FastAPI(title='PlanSense')
def db():
 c=sqlite3.connect(ROOT/'plansense.db');c.execute('CREATE TABLE IF NOT EXISTS projects(id TEXT PRIMARY KEY, name TEXT, plan TEXT)');return c
class Project(BaseModel):
 name:str='Untitled'; plan:list[dict]=[]
@app.get('/api/projects')
def projects():
 with db() as c:return [{'id':i,'name':n,'plan':json.loads(p)} for i,n,p in c.execute('SELECT * FROM projects')]
@app.put('/api/projects/{id}')
def save(id:str,p:Project):
 with db() as c:c.execute('INSERT OR REPLACE INTO projects VALUES(?,?,?)',(id,p.name,json.dumps(p.plan)))
 return {'id':id}
@app.delete('/api/projects/{id}')
def remove(id:str):
 with db() as c:c.execute('DELETE FROM projects WHERE id=?',(id,))
 return {'ok':True}
app.mount('/',StaticFiles(directory=ROOT/'static',html=True),name='static')
