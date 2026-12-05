import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useState, type FormEvent } from "react";
import { api } from "../../api/instance";
import type { Collection } from "../../api/types";
import { Button } from "../../components/ui/Button";
import { Dialog } from "../../components/ui/Dialog";
import { TextAreaField, TextField } from "../../components/ui/Fields";
import { Alert } from "../../components/ui/Feedback";
import { useToast } from "../../components/ui/Toast";
import { getErrorMessage } from "../../lib/errors";
import { COLLECTION_DESCRIPTION_MAX, COLLECTION_NAME_MAX, hasErrors, validateCollection, type CollectionValues, type FieldErrors } from "../../lib/validation";
import { queryKeys } from "../queries";

/** Create (collection === null) or edit a collection. Mount it only while open. */
export function CollectionFormDialog({ collection, onClose }: { collection: Collection | null; onClose: () => void }) {
  const [values, setValues] = useState<CollectionValues>({
    name: collection?.name ?? "",
    description: collection?.description ?? ""
  });
  const [errors, setErrors] = useState<FieldErrors<keyof CollectionValues>>({});
  const [serverError, setServerError] = useState<string | null>(null);
  const queryClient = useQueryClient();
  const toast = useToast();

  const mutation = useMutation({
    mutationFn: (input: { name: string; description: string | null }) =>
      collection ? api.collections.update(collection.id, input) : api.collections.create(input)
  });

  const handleSubmit = async (event: FormEvent<HTMLFormElement>): Promise<void> => {
    event.preventDefault();
    setServerError(null);
    const found = validateCollection(values);
    setErrors(found);
    if (hasErrors(found)) return;

    const description = values.description.trim();
    try {
      await mutation.mutateAsync({ name: values.name.trim(), description: description === "" ? null : description });
      await queryClient.invalidateQueries({ queryKey: queryKeys.collections });
      toast.success(collection ? "Collection updated." : "Collection created.");
      onClose();
    } catch (error) {
      setServerError(getErrorMessage(error));
    }
  };

  return (
    <Dialog title={collection ? "Edit collection" : "New collection"} onClose={onClose}>
      <form onSubmit={(event) => void handleSubmit(event)} noValidate className="space-y-4">
        {serverError && <Alert variant="error">{serverError}</Alert>}
        <TextField
          label="Name"
          value={values.name}
          onChange={(event) => setValues({ ...values, name: event.target.value })}
          error={errors.name}
          maxLength={COLLECTION_NAME_MAX + 20}
          autoFocus
        />
        <TextAreaField
          label="Description"
          optional
          rows={3}
          value={values.description}
          onChange={(event) => setValues({ ...values, description: event.target.value })}
          error={errors.description}
          maxLength={COLLECTION_DESCRIPTION_MAX + 50}
        />
        <div className="flex justify-end gap-2 pt-2">
          <Button onClick={onClose}>Cancel</Button>
          <Button type="submit" variant="primary" loading={mutation.isPending}>
            {collection ? "Save" : "Create"}
          </Button>
        </div>
      </form>
    </Dialog>
  );
}
