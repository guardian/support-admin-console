import AddIcon from '@mui/icons-material/Add';
import CloseIcon from '@mui/icons-material/Close';
import { Alert, Typography } from '@mui/material';
import React from 'react';
import { useFieldArray, useForm, useWatch } from 'react-hook-form';
import { ChoiceCardsSettings } from '../../models/choiceCards';
import {
  countDefaultCards,
  FormData,
  sanitizeChoiceCardsSettings,
} from '../../utils/defaultChoiceCards';
import { ChoiceCardEditor } from '../channelManagement/choiceCards/ChoiceCardEditor';
import {
  AddButton,
  ChoiceCardRow,
  DeleteButton,
  HelperText,
  RegionCard,
  RegionContent,
} from './styles';

interface CardsPerRegionEditorProps {
  label: string;
  idPrefix: string;
  settings: ChoiceCardsSettings;
  disabled: boolean;
  onChange: (settings: ChoiceCardsSettings) => void;
  onValidationChange: (isValid: boolean) => void;
}

export const CardsPerRegionEditor: React.FC<CardsPerRegionEditorProps> = ({
  label,
  idPrefix,
  settings,
  disabled,
  onChange,
  onValidationChange,
}) => {
  const formMethods = useForm<FormData>({
    defaultValues: {
      choiceCards: settings.choiceCards,
      hasOneDefault: countDefaultCards(settings.choiceCards) === 1,
    },
    mode: 'onChange',
  });
  const { fields, append, remove } = useFieldArray({
    control: formMethods.control,
    name: 'choiceCards',
  });
  const watchedChoiceCards = useWatch({
    control: formMethods.control,
    name: 'choiceCards',
  });
  const defaultCardCount = countDefaultCards(watchedChoiceCards);
  const defaultCardError = formMethods.formState.errors.hasOneDefault;

  React.useEffect(() => {
    if (watchedChoiceCards.length === 0) {
      if (defaultCardError) {
        formMethods.clearErrors('hasOneDefault');
      }
      onValidationChange(true);
      return;
    }

    if (defaultCardCount !== 1) {
      const message =
        defaultCardCount === 0
          ? 'One card must be set as the default'
          : 'Only one card can be set as the default';
      if (defaultCardError?.message !== message) {
        formMethods.setError('hasOneDefault', { type: 'custom', message });
      }
      onValidationChange(false);
      return;
    }

    if (defaultCardError) {
      formMethods.clearErrors('hasOneDefault');
    }
    onValidationChange(
      Object.keys(formMethods.formState.errors).every((field) => field === 'hasOneDefault'),
    );
  }, [
    watchedChoiceCards.length,
    defaultCardCount,
    defaultCardError,
    formMethods,
    formMethods.formState.errors,
    onValidationChange,
  ]);

  const handleFieldChange = () => {
    onChange(sanitizeChoiceCardsSettings(formMethods.getValues()));
  };

  return (
    <RegionCard variant="outlined">
      <RegionContent>
        <div>
          <Typography variant="h6">{label}</Typography>
          {label !== 'Default fallback' && (
            <HelperText variant="body2">
              Leave this region empty to continue using fallback settings.
            </HelperText>
          )}
        </div>
        {formMethods.formState.errors.hasOneDefault && (
          <Alert severity="error">{formMethods.formState.errors.hasOneDefault.message}</Alert>
        )}
        {fields.map((choiceCard, idx) => (
          <ChoiceCardRow key={choiceCard.id}>
            <ChoiceCardEditor
              choiceCard={choiceCard}
              onChange={(updatedCard) => {
                formMethods.setValue(`choiceCards.${idx}`, updatedCard, { shouldValidate: true });
                handleFieldChange();
              }}
              isDisabled={disabled}
              index={idx}
              formMethods={formMethods}
              hideDestination={true}
              idPrefix={`${idPrefix}-`}
            />
            <DeleteButton
              onClick={() => {
                remove(idx);
                handleFieldChange();
              }}
              disabled={disabled}
              variant="outlined"
              size="small"
              startIcon={<CloseIcon />}
            >
              Delete
            </DeleteButton>
          </ChoiceCardRow>
        ))}
        <AddButton
          onClick={() => {
            append({
              product: { supportTier: 'Contribution', ratePlan: 'Monthly' },
              label: '',
              benefits: [],
              isDefault: false,
            });
            handleFieldChange();
          }}
          disabled={disabled || fields.length >= 3}
          variant="contained"
          size="medium"
          startIcon={<AddIcon />}
        >
          Add choice card
        </AddButton>
      </RegionContent>
    </RegionCard>
  );
};
