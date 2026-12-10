import { useMemo, useState } from "react";
import { useFieldArray, useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";

import { recipeCreateSchema, recipeSchema } from "../schemas/recipe.schema";
import {
  buildRecipePayload,
  createRecipeFormDefaults,
  DEFAULT_RECIPE_INGREDIENT,
  DEFAULT_RECIPE_MEASUREMENT,
  extractRecipeErrorMessage,
  toRecipeFormValues,
} from "../dto/recipe.dto";

export function useRecipeForm({
  recipe,
  onSubmit,
  allowEmptyIngredientRows = false,
}) {
  const [error, setError] = useState("");
  const values = useMemo(
    () => (recipe ? toRecipeFormValues(recipe) : createRecipeFormDefaults()),
    [recipe],
  );
  const form = useForm({
    resolver: zodResolver(
      allowEmptyIngredientRows ? recipeCreateSchema : recipeSchema,
    ),
    values,
    mode: "onChange",
  });
  const ingredients = useFieldArray({
    control: form.control,
    name: "ingredients",
  });
  const measurements = useFieldArray({
    control: form.control,
    name: "measurements",
  });

  function addIngredient(categoryGroup) {
    const ingredient = { ...DEFAULT_RECIPE_INGREDIENT };
    if (categoryGroup) ingredient.category_group = categoryGroup;
    ingredients.append(ingredient);
  }

  function removeIngredient(index) {
    if (allowEmptyIngredientRows || ingredients.fields.length > 1) {
      ingredients.remove(index);
    }
  }

  function addMeasurement() {
    measurements.append({ ...DEFAULT_RECIPE_MEASUREMENT });
  }

  async function submit(data) {
    setError("");
    try {
      await onSubmit(buildRecipePayload(data));
    } catch (submitError) {
      setError(extractRecipeErrorMessage(submitError));
    }
  }

  return {
    ...form,
    error,
    ingredientFields: ingredients.fields,
    measurementFields: measurements.fields,
    handleAddIngredient: addIngredient,
    handleRemoveIngredient: removeIngredient,
    handleAddMeasurement: addMeasurement,
    handleRemoveMeasurement: measurements.remove,
    handleSubmit: form.handleSubmit(submit),
  };
}
