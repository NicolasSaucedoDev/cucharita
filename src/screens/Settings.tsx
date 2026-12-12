import { useLiveQuery } from 'dexie-react-hooks'
import { useRef, useState } from 'react'
import { Link } from 'react-router'
import { ScreenHeader } from '../app/AppShell'
import { useMeta } from '../app/hooks'
import { getThemePreference, setThemePreference, type ThemePreference } from '../app/theme'
import { exportBackup, formatBytes } from '../data/backupIO'
import {
  applyImport,
  deleteAllData,
  previewImport,
  StorageFullError,
  storageSummary,
  type ImportPreview,
} from '../data/repo'
import { BackupError, daysSince, parseBackup } from '../domain/backup'
import { BottomSheet } from '../ui/BottomSheet'
import { Button } from '../ui/Button'
import { cx } from '../ui/cx'
import { Icon, type IconName } from '../ui/Icon'
import { SegmentedControl } from '../ui/SegmentedControl'
import { TextField } from '../ui/TextField'
import { useToast } from '../ui/toast-context'

export const APP_VERSION = '1.0.0'

function Card({ title, children }: { title: string; children: React.ReactNode }) {
  const id = `card-${title.replace(/\s+/g, '-').toLowerCase()}`
  return (
    <section
      aria-labelledby={id}
      className="bg-surface shadow-card flex flex-col gap-3 rounded-lg p-4"
    >
      <h2 id={id} className="text-lg font-bold">
        {title}
      </h2>
      {children}
    </section>
  )
}

export default function Settings() {
  const toast = useToast()
  const lastBackupAt = useMeta<number>('lastBackupAt')
  const summary = useLiveQuery(() => storageSummary(), [])
  const [theme, setTheme] = useState<ThemePreference>(getThemePreference)
  const [exporting, setExporting] = useState(false)
  const [preview, setPreview] = useState<ImportPreview | null>(null)
  const [importing, setImporting] = useState(false)
  const [deleteOpen, setDeleteOpen] = useState(false)
  const [confirmText, setConfirmText] = useState('')
  const fileRef = useRef<HTMLInputElement>(null)

  const days = daysSince(lastBackupAt ?? null)
  const stale = days === null || days >= 30
  const lastText =
    lastBackupAt === undefined
      ? '…'
      : days === null
        ? 'Todavía no hiciste ninguna copia.'
        : days === 0
          ? 'Última copia: hoy.'
          : days === 1
            ? 'Última copia: ayer.'
            : `Última copia: hace ${days} días.`

  async function doExport() {
    setExporting(true)
    try {
      const r = await exportBackup()
      toast.show({
        message: `Copia lista: ${r.recipes} ${r.recipes === 1 ? 'receta' : 'recetas'}, ${r.images} ${r.images === 1 ? 'foto' : 'fotos'} (${formatBytes(r.bytes)}).`,
      })
    } catch (e) {
      if ((e as Error).name !== 'AbortError')
        toast.show({ message: 'No pudimos crear la copia. Probá de nuevo.', tone: 'error' })
    } finally {
      setExporting(false)
    }
  }

  async function onFile(file: File | undefined) {
    if (!file) return
    try {
      const text = await file.text()
      const p = await previewImport(parseBackup(text))
      setPreview(p)
    } catch (e) {
      toast.show({
        message:
          e instanceof BackupError
            ? e.message
            : 'Este archivo no es una copia de Cucharita o está dañado. No se cambió nada.',
        tone: 'error',
        duration: 6000,
      })
    }
  }

  async function doImport() {
    if (!preview) return
    setImporting(true)
    try {
      const r = await applyImport(preview)
      const parts = []
      if (r.added) parts.push(`${r.added} ${r.added === 1 ? 'receta nueva' : 'recetas nuevas'}`)
      if (r.updated) parts.push(`${r.updated} ${r.updated === 1 ? 'actualizada' : 'actualizadas'}`)
      toast.show({
        message: parts.length
          ? `Listo: ${parts.join(' y ')}.`
          : 'Ya tenías todas esas recetas. No se cambió nada.',
      })
      setPreview(null)
    } catch (e) {
      toast.show({
        message: e instanceof StorageFullError ? e.message : 'No pudimos restaurar la copia.',
        tone: 'error',
      })
    } finally {
      setImporting(false)
    }
  }

  async function doDeleteAll() {
    await deleteAllData()
    setDeleteOpen(false)
    setConfirmText('')
    toast.show({ message: 'Se borraron todas las recetas.' })
  }

  const p = preview?.plan

  return (
    <main className="mx-auto flex max-w-lg flex-col gap-4 pb-8">
      <ScreenHeader title="Ajustes" />
      <div className="flex flex-col gap-4 px-4">
        <Card title="Copia de seguridad">
          <p
            className={cx(
              'flex items-center gap-2 font-semibold',
              stale ? 'text-warning-ink' : 'text-ink',
            )}
          >
            {stale && <Icon name="alert" size={18} />}
            {lastText}
          </p>
          <p className="text-ink-muted">
            Tus recetas viven solo en este celular. Guardá una copia por si lo perdés o lo cambiás.
          </p>
          <Button size="lg" icon="download" loading={exporting} onClick={() => void doExport()}>
            Descargar copia
          </Button>
          <Button variant="secondary" icon="upload" onClick={() => fileRef.current?.click()}>
            Restaurar desde un archivo
          </Button>
          <input
            ref={fileRef}
            type="file"
            accept=".json,application/json"
            className="sr-only"
            tabIndex={-1}
            aria-label="Elegir archivo de copia"
            data-testid="import-input"
            onChange={(e) => {
              void onFile(e.target.files?.[0])
              e.target.value = ''
            }}
          />
        </Card>

        <Card title="Apariencia">
          <SegmentedControl<ThemePreference>
            label="Tema"
            value={theme}
            onChange={(v) => {
              setTheme(v)
              setThemePreference(v)
            }}
            options={[
              { value: 'system', label: 'Automático' },
              { value: 'light', label: 'Claro', icon: 'sun' },
              { value: 'dark', label: 'Oscuro', icon: 'moon' },
            ]}
          />
        </Card>

        <Card title="Almacenamiento">
          {summary ? (
            <>
              <p>
                {summary.recipes} {summary.recipes === 1 ? 'receta' : 'recetas'} · {summary.images}{' '}
                {summary.images === 1 ? 'foto' : 'fotos'}
                {summary.usage !== undefined ? ` · ${formatBytes(summary.usage)}` : ''}
              </p>
              {summary.usage !== undefined && summary.quota ? (
                <div>
                  <div
                    className="bg-surface-2 h-2 overflow-hidden rounded-full"
                    role="progressbar"
                    aria-label="Espacio usado"
                    aria-valuemin={0}
                    aria-valuemax={100}
                    aria-valuenow={Math.round((summary.usage / summary.quota) * 100)}
                  >
                    <div
                      className="bg-primary h-full rounded-full"
                      style={{
                        width: `${Math.max(2, Math.min(100, (summary.usage / summary.quota) * 100))}%`,
                      }}
                    />
                  </div>
                  <p className="text-ink-muted mt-1 text-sm">
                    {Math.max(1, Math.round((summary.usage / summary.quota) * 100))} % del espacio
                    disponible
                  </p>
                </div>
              ) : null}
              {summary.persisted !== undefined && (
                <p className="text-ink-muted text-sm">
                  {summary.persisted
                    ? '✓ Protegido: el navegador no va a borrar tus recetas para liberar espacio.'
                    : 'El navegador podría borrar datos si se queda sin espacio. Hacé copias seguido.'}
                </p>
              )}
            </>
          ) : (
            <p className="text-ink-muted">Calculando…</p>
          )}
        </Card>

        <Card title="Ayuda">
          <nav aria-label="Ayuda">
            <ul className="-mx-2 flex flex-col">
              <HelpLink to="/ajustes/ayuda#instalar" icon="download">
                Cómo instalar la app
              </HelpLink>
              <HelpLink to="/ajustes/ayuda#compartir" icon="share">
                Cómo guardar desde TikTok o Instagram
              </HelpLink>
              <HelpLink to="/ajustes/ayuda#bienvenida" icon="info">
                Ver la bienvenida de nuevo
              </HelpLink>
            </ul>
          </nav>
        </Card>

        <Card title="Zona peligrosa">
          <Button variant="danger" icon="trash" onClick={() => setDeleteOpen(true)}>
            Borrar todas las recetas
          </Button>
        </Card>

        <p className="text-ink-muted pb-4 text-center text-sm">
          Cucharita v{APP_VERSION} · Privada: nada sale de tu celular.
        </p>
      </div>

      <BottomSheet
        open={preview !== null}
        onClose={() => setPreview(null)}
        title="Restaurar copia"
        description="No se borra nada de lo que ya tenés."
      >
        {p && (
          <div className="flex flex-col gap-4">
            <ul className="flex flex-col gap-1">
              <li>
                Se agregan <strong>{p.toAdd.length}</strong>{' '}
                {p.toAdd.length === 1 ? 'receta nueva' : 'recetas nuevas'}.
              </li>
              <li>
                Se actualizan <strong>{p.toUpdate.length}</strong> con una versión más nueva.
              </li>
              {p.unchanged > 0 && (
                <li className="text-ink-muted">
                  {p.unchanged} ya {p.unchanged === 1 ? 'estaba' : 'estaban'} igual y no se tocan.
                </li>
              )}
            </ul>
            <Button size="lg" block loading={importing} onClick={() => void doImport()}>
              Restaurar
            </Button>
            <Button size="lg" block variant="ghost" onClick={() => setPreview(null)}>
              Cancelar
            </Button>
          </div>
        )}
      </BottomSheet>

      <BottomSheet
        open={deleteOpen}
        onClose={() => {
          setDeleteOpen(false)
          setConfirmText('')
        }}
        title="¿Borrar todas las recetas?"
        description="Esto no se puede deshacer. Si querés, descargá una copia antes."
      >
        <form
          className="flex flex-col gap-4"
          onSubmit={(e) => {
            e.preventDefault()
            if (confirmText.trim().toUpperCase() === 'BORRAR') void doDeleteAll()
          }}
        >
          <TextField
            label="Escribí BORRAR para confirmar"
            value={confirmText}
            autoCapitalize="characters"
            autoComplete="off"
            onChange={(e) => setConfirmText(e.target.value)}
          />
          <Button
            type="submit"
            size="lg"
            block
            variant="danger"
            disabled={confirmText.trim().toUpperCase() !== 'BORRAR'}
          >
            Borrar todo
          </Button>
        </form>
      </BottomSheet>
    </main>
  )
}

function HelpLink({
  to,
  icon,
  children,
}: {
  to: string
  icon: IconName
  children: React.ReactNode
}) {
  return (
    <li>
      <Link to={to} className="hover:bg-surface-2 flex min-h-12 items-center gap-3 rounded-md px-2">
        <Icon name={icon} size={20} className="text-primary" />
        <span className="flex-1">{children}</span>
        <Icon name="chevronRight" size={20} className="text-ink-muted" />
      </Link>
    </li>
  )
}
