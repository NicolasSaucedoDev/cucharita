import { useEffect } from 'react'
import { useLocation, useNavigate } from 'react-router'
import { setMeta } from '../data/repo'
import { Button, IconButton } from '../ui/Button'

export default function Help() {
  const navigate = useNavigate()
  const { hash } = useLocation()
  const installed =
    typeof window.matchMedia === 'function' &&
    window.matchMedia('(display-mode: standalone)').matches

  useEffect(() => {
    if (hash) document.getElementById(hash.slice(1))?.scrollIntoView()
  }, [hash])

  return (
    <main className="mx-auto flex max-w-lg flex-col gap-4 pb-8">
      <header className="flex items-center gap-2 px-2 pt-[max(0.5rem,env(safe-area-inset-top))]">
        <IconButton icon="chevronLeft" label="Volver" onClick={() => navigate('/ajustes')} />
        <h1 className="text-2xl font-extrabold">Ayuda</h1>
      </header>
      <div className="flex flex-col gap-4 px-4">
        <section
          id="instalar"
          className="bg-surface shadow-card flex scroll-mt-4 flex-col gap-2 rounded-lg p-4"
        >
          <h2 className="text-lg font-bold">Cómo instalar la app</h2>
          {installed ? (
            <p className="text-accent font-semibold">¡Ya la tenés instalada!</p>
          ) : (
            <p className="text-ink-muted">
              Así la abrís como cualquier app y funciona sin internet.
            </p>
          )}
          <h3 className="mt-2 font-semibold">Android (Chrome)</h3>
          <ol className="list-decimal pl-5">
            <li>Tocá el menú ⋮ arriba a la derecha.</li>
            <li>
              Elegí <strong>Instalar app</strong> (o “Agregar a la pantalla principal”).
            </li>
          </ol>
          <h3 className="mt-2 font-semibold">iPhone (Safari)</h3>
          <ol className="list-decimal pl-5">
            <li>Tocá el botón Compartir (el cuadrado con la flecha para arriba).</li>
            <li>
              Elegí <strong>Agregar a inicio</strong>.
            </li>
          </ol>
        </section>

        <section
          id="compartir"
          className="bg-surface shadow-card flex scroll-mt-4 flex-col gap-2 rounded-lg p-4"
        >
          <h2 className="text-lg font-bold">Cómo guardar desde TikTok o Instagram</h2>
          <h3 className="font-semibold">Android</h3>
          <p>
            Con la app instalada, en el video tocá <strong>Compartir</strong> y elegí{' '}
            <strong>Cucharita</strong>. Se abre con el link listo: solo tocá Guardar.
          </p>
          <h3 className="mt-2 font-semibold">iPhone</h3>
          <p>
            En el video tocá <strong>Compartir → Copiar link</strong>. Después abrí Cucharita, tocá{' '}
            <strong>Guardar</strong> y <strong>Pegar link</strong>.
          </p>
        </section>

        <section
          id="bienvenida"
          className="bg-surface shadow-card flex scroll-mt-4 flex-col gap-2 rounded-lg p-4"
        >
          <h2 className="text-lg font-bold">La bienvenida</h2>
          <p className="text-ink-muted">
            Volvé a ver la explicación del principio en la pantalla de recetas.
          </p>
          <Button
            variant="secondary"
            onClick={async () => {
              await setMeta('onboardingDone', null)
              navigate('/')
            }}
          >
            Ver la bienvenida de nuevo
          </Button>
        </section>

        <section className="bg-surface shadow-card flex flex-col gap-2 rounded-lg p-4">
          <h2 className="text-lg font-bold">Privacidad</h2>
          <p className="text-ink-muted">
            Cucharita no tiene cuentas ni servidores. Tus recetas y fotos quedan guardadas solo en
            este celular. Lo único que sale es el pedido del título y la miniatura cuando pegás un
            link de YouTube o TikTok.
          </p>
        </section>
      </div>
    </main>
  )
}
