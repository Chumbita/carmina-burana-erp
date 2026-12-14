import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/Dialog";

import { useRecipeForm } from "../hooks/useRecipeForm";
import { useRecipeFormOptions } from "../hooks/useRecipeFormOptions";
import { RecipeForm } from "./RecipeForm";

export function RecipeFormDialog({ open, onClose, onSubmit, saving = false }) {
  const options = useRecipeFormOptions(open);
  const formHook = useRecipeForm({ onSubmit });

  return (
    <Dialog open={open} onOpenChange={(nextOpen) => !nextOpen && onClose()}>
      <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-3xl">
        <DialogHeader>
          <DialogTitle>Nueva receta</DialogTitle>
        </DialogHeader>
        <RecipeForm
          formHook={formHook}
          options={options}
          onCancel={onClose}
          saving={saving}
          submitLabel="Crear receta"
        />
      </DialogContent>
    </Dialog>
  );
}
