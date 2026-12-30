"""Configuración en un solo lugar. Orden: variable de entorno, config.json (local, nunca se empaqueta ni se sube), valor por defecto.
Ver config.ejemplo.json. Ninguna ruta de un computador en particular va en el código."""
import json, os
R = os.path.dirname(os.path.abspath(__file__))
def _archivo():
    try:
        with open(os.environ.get('IHI_CONFIG', os.path.join(R, 'config.json')), encoding='utf-8') as f: d = json.load(f)
        return d if isinstance(d, dict) else {}
    except FileNotFoundError: return {}
    except ValueError: print('config.json no se puede leer; se usan los valores por defecto', flush=True); return {}
_A = _archivo()
def v(entorno, clave, x=''): return os.environ.get(entorno) or _A.get(clave) or x
DATOS = os.path.expanduser(v('IHI_DATOS', 'datos', os.path.join(R, 'datos')))
IH_RUTA = os.path.expanduser(v('IH_RUTA', 'ih_ruta'))          # carpeta de Intelligence Health, si está en el mismo equipo
IH_URL = v('IHI_IH_URL', 'ih_url').rstrip('/')                  # o dirección de su servidor
UNION_TOKEN = v('IH_UNION_TOKEN', 'union_token')                # clave compartida entre los dos servidores
IH_WEB = v('IHI_IH_WEB', 'ih_web') or IH_URL                    # a dónde llevan los enlaces "Ver en Intelligence Health"
URL = v('IHI_BASE_URL', 'url', 'http://localhost:8090').rstrip('/')
WEB = v('IHI_WEB', 'web') or ('' if '//localhost' in URL else URL)
ADMINS = [x.strip().lower() for x in v('IHI_ADMIN_EMAILS', 'admin_emails').split(',') if x.strip()]
RESEND = os.environ.get('RESEND_API_KEY', '')                   # los secretos solo por variable de entorno
CLAVE = os.environ.get('IHI_CLAVE_DATOS', '')
DE = v('IHI_MAIL_FROM', 'mail_from', 'IH- Importaciones <informes@example.com>')
USU_PROYECTO = v('IHI_USUARIOS_PROYECTO', 'usuarios_proyecto')      # usuarios de la versión pública (Firebase). Vacío = apagado. Ver usuarios/GUIA.md
USU_CLAVE = v('IHI_USUARIOS_CLAVE', 'usuarios_clave')            # clave web: es pública por diseño, no es una contraseña
USU_FECHA = v('IHI_USUARIOS_FECHA', 'usuarios_fecha', __import__('datetime').date.today().isoformat())  # día en que se encendió, para las novedades
PROXIES = int(v('IHI_PROXIES', 'proxies', 0))
SEGURA = URL.startswith('https://') or bool(os.environ.get('COOKIE_SEGURA'))
