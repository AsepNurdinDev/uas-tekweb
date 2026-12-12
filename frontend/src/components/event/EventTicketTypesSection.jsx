import { Plus, Trash2 } from 'lucide-react';
import { FormField } from '@/components/common/FormFields';
import {
  Button,
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
  Input,
} from '@/components/common/ui';

export function EventTicketTypesSection({ fields, register, errors, onAppend, onRemove }) {
  return (
    <Card>
      <CardHeader className="flex flex-row items-center justify-between space-y-0">
        <div>
          <CardTitle>Jenis Tiket</CardTitle>
          <CardDescription>
            Tambahkan minimal satu jenis tiket. Gunakan harga 0 untuk tiket gratis.
          </CardDescription>
        </div>
        <Button
          type="button"
          variant="outline"
          size="sm"
          onClick={() =>
            onAppend({
              name: '',
              description: '',
              price: 0,
              quota: 25,
              sales_starts_at: '',
              sales_ends_at: '',
            })
          }
        >
          <Plus className="h-4 w-4" />
          Tambah Tiket
        </Button>
      </CardHeader>

      <CardContent className="space-y-4">
        {fields.map((field, index) => (
          <div
            key={field.id}
            className="space-y-3 rounded-xl border border-slate-200 bg-slate-50/60 p-4"
          >
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                Tiket #{index + 1}
              </span>
              {fields.length > 1 && (
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  disabled={(field.sold ?? 0) > 0}
                  onClick={() => onRemove(index)}
                  className="h-7 text-red-600 hover:bg-red-50 hover:text-red-700"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                  Hapus
                </Button>
              )}
            </div>

            <div className="grid gap-3 sm:grid-cols-3">
              <FormField
                id={`ticket_types.${index}.name`}
                label="Nama Tiket"
                required
                error={errors.ticket_types?.[index]?.name?.message}
              >
                <Input
                  id={`ticket_types.${index}.name`}
                  placeholder="Contoh: Early Bird / VIP"
                  {...register(`ticket_types.${index}.name`)}
                />
              </FormField>

              <FormField
                id={`ticket_types.${index}.price`}
                label="Harga (IDR)"
                required
                error={errors.ticket_types?.[index]?.price?.message}
              >
                <Input
                  id={`ticket_types.${index}.price`}
                  type="number"
                  min={0}
                  step={1000}
                  {...register(`ticket_types.${index}.price`)}
                />
              </FormField>

              <FormField
                id={`ticket_types.${index}.quota`}
                label="Kuota"
                required
                error={errors.ticket_types?.[index]?.quota?.message}
              >
                <Input
                  id={`ticket_types.${index}.quota`}
                  type="number"
                  min={1}
                  {...register(`ticket_types.${index}.quota`)}
                />
              </FormField>
            </div>

            <div className="grid gap-3 sm:grid-cols-2">
              <FormField
                id={`ticket_types.${index}.sales_starts_at`}
                label="Berlaku Mulai (Opsional)"
                hint="Kosongkan jika langsung dibuka saat terbit."
                error={errors.ticket_types?.[index]?.sales_starts_at?.message}
              >
                <Input
                  id={`ticket_types.${index}.sales_starts_at`}
                  type="datetime-local"
                  {...register(`ticket_types.${index}.sales_starts_at`)}
                />
              </FormField>

              <FormField
                id={`ticket_types.${index}.sales_ends_at`}
                label="Berlaku Sampai (Opsional)"
                hint="Kosongkan jika berlaku sampai event dimulai."
                error={errors.ticket_types?.[index]?.sales_ends_at?.message}
              >
                <Input
                  id={`ticket_types.${index}.sales_ends_at`}
                  type="datetime-local"
                  {...register(`ticket_types.${index}.sales_ends_at`)}
                />
              </FormField>
            </div>

            <FormField
              id={`ticket_types.${index}.description`}
              label="Keterangan Tiket (Opsional)"
              error={errors.ticket_types?.[index]?.description?.message}
            >
              <Input
                id={`ticket_types.${index}.description`}
                placeholder="Contoh: Termasuk sertifikat dan snack"
                {...register(`ticket_types.${index}.description`)}
              />
            </FormField>
          </div>
        ))}
      </CardContent>
    </Card>
  );
}
