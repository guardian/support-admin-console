import { Autocomplete, Checkbox, FormControlLabel, TextField, Typography } from '@mui/material';
import { styled } from '@mui/material/styles';
import React, { JSX, useCallback, useEffect, useState } from 'react';
import { Controller, useForm, useWatch } from 'react-hook-form';
import { Inline1Message, Inline1Variant } from '../../../models/inline1';
import type { Inline1MessageType } from '../../../models/inline1';
import { ResponsiveImage } from '../../../models/shared';
import { stringToHexColour } from '../../../utils/bannerDesigns';
import { ResponsiveImageEditor } from '../../shared/ResponsiveImageEditor';
import VariantCtaFieldsEditor from '../../tests/variants/variantCtaFieldsEditor';
import { Inline1EditorConfig } from '../helpers/shared';
import {
  EMPTY_ERROR_HELPER_TEXT,
  noHtmlValidator,
  templateValidatorForPlatform,
} from '../helpers/validation';
import useValidation from '../hooks/useValidation';
import { RichTextEditorSingleLine, RteMenuConstraints } from '../richTextEditor/richTextEditor';
import TypedRadioGroup from '../TypedRadioGroup';
import BidScoreEditor from './BidScoreEditor';
import BudgetEditor from './BudgetEditor';
import PerformanceButton from './PerformanceButton';
import ThemeSelector, { SelectedPalette } from './themeSelector';

const Container = styled('div')(({ theme }) => ({
  width: '100%',
  padding: theme.spacing(2, 4),
  '& > * + *': {
    marginTop: theme.spacing(3),
  },
}));

const Section = styled('div')(({ theme }) => ({
  '& > * + *': {
    marginTop: theme.spacing(1),
  },
}));

const HorizontalRadioGroup = styled('div')(({ theme }) => ({
  '& .MuiFormGroup-root': {
    flexDirection: 'row',
    columnGap: theme.spacing(8),
  },
}));

const SectionHeader = styled(Typography)(({ theme }) => ({
  fontSize: 16,
  color: theme.palette.grey[900],
  fontWeight: 500,
}));

const CheckboxContainer = styled('div')(({ theme }) => ({
  marginTop: theme.spacing(2),
  marginBottom: theme.spacing(2),
}));

type SupportMessage = Extract<Inline1Message, { type: 'Inline1SupportMessage' }>;
type NewsletterMessage = Extract<Inline1Message, { type: 'Inline1NewsletterMessage' }>;
type NewsletterData = {
  id: string;
  status: string;
};
type SupportCopy = Pick<SupportMessage, 'heading' | 'body'>;

const getSupportCopyHelperText = (
  value: string | undefined,
  maxCharacters: number,
  errorMessage?: string,
): string => {
  const { body } = new DOMParser().parseFromString(value ?? '', 'text/html');
  const characterCount = [...body.textContent].length;
  const countText = `Recommended max ${maxCharacters} characters, including spaces and punctuation, currently ${characterCount}/${maxCharacters}`;
  return errorMessage ? `${errorMessage} — ${countText}` : countText;
};

const EMPTY_IMAGE: ResponsiveImage = {
  mobileUrl: '',
  tabletUrl: '',
  desktopUrl: '',
};

interface MessageEditorProps<M extends Inline1Message> {
  message: M;
  onChange: (message: M) => void;
  onValidationChange: (isValid: boolean) => void;
  isDisabled: boolean;
  inline1EditorConfig?: Inline1EditorConfig;
}

interface CopyFieldConfig {
  validateCopy: (text: string | undefined) => string | undefined;
  rteMenuConstraints: RteMenuConstraints;
}

// Derives the heading/body rich text validation + toolbar config from the editor's platform.
// Shared by both the support-revenue message and newsletter message editors below.
const buildCopyFieldConfig = (inline1EditorConfig?: Inline1EditorConfig): CopyFieldConfig => {
  const templateValidator = templateValidatorForPlatform('DOTCOM');
  const { platform } = inline1EditorConfig ?? { platform: 'DOTCOM' };
  const enableHtml = platform === 'DOTCOM';
  const htmlValidator = enableHtml ? () => undefined : noHtmlValidator;

  return {
    validateCopy: (text) => (text ? (templateValidator(text) ?? htmlValidator(text)) : undefined),
    rteMenuConstraints: {
      enableHtml,
      enableBold: true,
      enableItalic: true,
      enableStrikethrough: true,
      enableLink: true,
    },
  };
};

const SupportMessageEditor: React.FC<MessageEditorProps<SupportMessage>> = ({
  message,
  onChange,
  onValidationChange,
  isDisabled,
  inline1EditorConfig,
}: MessageEditorProps<SupportMessage>) => {
  const setValidationStatusForField = useValidation(onValidationChange);
  const { validateCopy, rteMenuConstraints } = buildCopyFieldConfig(inline1EditorConfig);
  const [hasImage, setHasImage] = useState<boolean>(message.image !== undefined);
  const hasHeaderImage = message.heading === undefined;

  const {
    setValue,
    trigger,
    control,
    formState: { errors },
  } = useForm<SupportCopy>({
    mode: 'onChange',
    defaultValues: { heading: message.heading, body: message.body },
  });

  const validateTextHeading = (heading: string | undefined): string | undefined =>
    heading ? validateCopy(heading) : EMPTY_ERROR_HELPER_TEXT;

  useEffect(() => {
    void trigger();
  }, [hasHeaderImage, trigger]);

  const hasRequiredHeading =
    hasHeaderImage || (message.heading !== undefined && message.heading !== '');
  useEffect(() => {
    setValidationStatusForField(
      'copy',
      hasRequiredHeading &&
        (hasHeaderImage || errors.heading === undefined) &&
        errors.body === undefined,
    );
  }, [
    hasRequiredHeading,
    hasHeaderImage,
    errors.heading,
    errors.body,
    setValidationStatusForField,
  ]);

  useEffect(() => {
    if (!hasImage) {
      setValidationStatusForField('image', true);
    }
  }, [hasImage, setValidationStatusForField]);

  const onImageValidationChange = useCallback(
    (isValid: boolean) => setValidationStatusForField('image', isValid),
    [setValidationStatusForField],
  );

  // Stable reference so the CTA editor's validation effect doesn't re-run every render.
  const onPrimaryCtaValidationChange = useCallback(
    (isValid: boolean) => setValidationStatusForField('primaryCta', isValid),
    [setValidationStatusForField],
  );

  const updateImage = (image: ResponsiveImage): void => {
    onChange({ ...message, image });
  };

  const updateHasImage = (checked: boolean): void => {
    setHasImage(checked);
    if (checked) {
      // Ticked but no image yet: block saving until the image editor reports valid.
      if (message.image === undefined) {
        setValidationStatusForField('image', false);
      }
    } else {
      onChange({ ...message, image: undefined });
    }
  };

  const updateHasHeaderImage = (checked: boolean): void => {
    setHasImage(checked);
    if (checked) {
      onChange({ ...message, heading: undefined });
      // Ticked but no image yet: block saving until the image editor reports valid.
      if (message.image === undefined) {
        setValidationStatusForField('image', false);
      }
    } else {
      onChange({
        ...message,
        heading: '',
        image: undefined,
      });
      setValue('heading', '', { shouldValidate: true });
    }
  };

  const applySelectedPalette = (selectedPalette: SelectedPalette): void => {
    const design = {
      style: selectedPalette.styleId,
      colourTheme: selectedPalette.themeId,
      colours: {
        basic: {
          background: stringToHexColour(selectedPalette.colours.background),
          bodyText: stringToHexColour(selectedPalette.colours.bodyText),
          headerText: stringToHexColour(selectedPalette.colours.heading),
          articleCountText: stringToHexColour(selectedPalette.colours.articleCountText),
          logo: stringToHexColour(selectedPalette.colours.logo),
        },
        primaryCta: {
          default: {
            text: stringToHexColour(selectedPalette.colours.primaryCta.text),
            background: stringToHexColour(selectedPalette.colours.primaryCta.background),
          },
        },
      },
    };
    onChange({
      ...message,
      design,
    });
  };

  return (
    <Container>
      <Section>
        <SectionHeader variant="h4">Supporter revenue message content</SectionHeader>

        <CheckboxContainer>
          <FormControlLabel
            control={
              <Checkbox
                checked={hasHeaderImage}
                onChange={(e) => updateHasHeaderImage(e.target.checked)}
                disabled={isDisabled}
              />
            }
            label="Replace heading with image"
          />
        </CheckboxContainer>

        <Controller
          name="heading"
          control={control}
          rules={{
            validate: (value) => (hasHeaderImage ? undefined : validateTextHeading(value)),
          }}
          render={({ field }) =>
            hasHeaderImage ? (
              <></>
            ) : (
              <RichTextEditorSingleLine
                error={errors.heading !== undefined}
                helperText={getSupportCopyHelperText(
                  field.value,
                  48,
                  errors.heading?.message ?? errors.heading?.type,
                )}
                copyData={field.value}
                updateCopy={(value) => {
                  field.onChange(value ?? '');
                  if (validateTextHeading(value) === undefined) {
                    onChange({ ...message, heading: value });
                  }
                }}
                name="heading"
                label="Heading"
                disabled={isDisabled}
                rteMenuConstraints={rteMenuConstraints}
              />
            )
          }
        />

        <Controller
          name="body"
          control={control}
          rules={{ required: EMPTY_ERROR_HELPER_TEXT, validate: validateCopy }}
          render={({ field }) => (
            <RichTextEditorSingleLine
              error={errors.body !== undefined}
              helperText={getSupportCopyHelperText(
                field.value,
                136,
                errors.body?.message ?? errors.body?.type,
              )}
              copyData={field.value}
              updateCopy={(value) => {
                const body = value ?? '';
                field.onChange(body);
                if (body && validateCopy(body) === undefined) {
                  onChange({ ...message, body });
                }
              }}
              name="body"
              label="Body"
              disabled={isDisabled}
              rteMenuConstraints={rteMenuConstraints}
            />
          )}
        />
      </Section>

      <Section>
        <SectionHeader variant="h4">Primary CTA</SectionHeader>
        <VariantCtaFieldsEditor
          cta={message.primaryCta}
          updateCta={(primaryCta) => onChange({ ...message, primaryCta })}
          onValidationChange={onPrimaryCtaValidationChange}
          isDisabled={isDisabled}
        />
      </Section>

      <Section>
        <SectionHeader variant="h4">Image</SectionHeader>
        <FormControlLabel
          control={
            <Checkbox
              checked={hasImage}
              onChange={(e) => updateHasImage(e.target.checked)}
              disabled={isDisabled || hasHeaderImage}
            />
          }
          label="Include an image"
        />
        {hasImage && (
          <ResponsiveImageEditor
            image={message.image ?? EMPTY_IMAGE}
            isDisabled={isDisabled}
            onValidationChange={onImageValidationChange}
            onChange={updateImage}
          />
        )}
      </Section>

      <Section>
        <SectionHeader variant="h4">Theme</SectionHeader>
        <ThemeSelector
          initialStyleId={message.design.style}
          initialThemeId={message.design.colourTheme}
          onChange={applySelectedPalette}
          isDisabled={isDisabled}
        />
      </Section>
    </Container>
  );
};

const NewsletterMessageEditor: React.FC<MessageEditorProps<NewsletterMessage>> = ({
  message,
  onChange,
  onValidationChange,
  isDisabled,
  inline1EditorConfig,
}: MessageEditorProps<NewsletterMessage>) => {
  const { validateCopy, rteMenuConstraints } = buildCopyFieldConfig(inline1EditorConfig);
  const {
    handleSubmit,
    trigger,
    control,
    formState: { errors },
  } = useForm<NewsletterMessage>({ mode: 'onChange', defaultValues: message });

  // Validate the initial values once on mount; mode: 'onChange' only validates after a change.
  useEffect(() => {
    void trigger();
  }, [trigger]);

  useEffect(() => {
    onValidationChange(
      errors.newsletterId === undefined &&
        errors.heading === undefined &&
        errors.body === undefined,
    );
  }, [errors.newsletterId, errors.heading, errors.body, onValidationChange]);

  const [newsletters, setNewsletters] = useState<NewsletterData[]>([]);
  const newsletterOptions = newsletters.map((newsletter) => newsletter.id);

  const selectedNewsletterId = useWatch({
    control,
    name: 'newsletterId',
  });
  const selectedNewsletter = newsletters.find(
    (newsletter) => newsletter.id === selectedNewsletterId,
  );
  const newsletterWarning =
    selectedNewsletter?.status !== 'live'
      ? `Warning: this newsletter's status is ${selectedNewsletter?.status}`
      : undefined;

  useEffect(() => {
    fetch(`/newsletters`)
      .then((response) => response.json())
      .then((data: { data: Array<{ identityName: string; status: string }> }) => {
        const newsletters = data.data.map((newsletter) => ({
          id: newsletter.identityName,
          status: newsletter.status,
        }));

        const filteredNewsletters = newsletters
          .filter((newsletter) => newsletter.status !== 'cancelled')
          .sort((a: { id: string }, b: { id: string }) => {
            if (a.id > b.id) {
              return 1;
            }
            return -1;
          });
        setNewsletters(filteredNewsletters);
      })
      .catch((error) => alert(`Error fetching newsletters data: ${error}`));
  }, []);

  return (
    <Container>
      <SectionHeader variant="h4">Newsletter sign ups content</SectionHeader>
      <Controller
        name="heading"
        control={control}
        rules={{ required: EMPTY_ERROR_HELPER_TEXT, validate: validateCopy }}
        render={({ field }) => (
          <RichTextEditorSingleLine
            error={errors.heading !== undefined}
            helperText={errors.heading ? (errors.heading.message ?? errors.heading.type) : ''}
            copyData={field.value}
            updateCopy={(value) => {
              field.onChange(value);
              void handleSubmit(onChange)();
            }}
            name="heading"
            label="Heading"
            disabled={isDisabled}
            rteMenuConstraints={rteMenuConstraints}
          />
        )}
      />
      <Controller
        name="body"
        control={control}
        rules={{ required: EMPTY_ERROR_HELPER_TEXT, validate: validateCopy }}
        render={({ field }) => (
          <RichTextEditorSingleLine
            error={errors.body !== undefined}
            helperText={errors.body ? (errors.body.message ?? errors.body.type) : ''}
            copyData={field.value}
            updateCopy={(value) => {
              field.onChange(value);
              void handleSubmit(onChange)();
            }}
            name="body"
            label="Body"
            disabled={isDisabled}
            rteMenuConstraints={rteMenuConstraints}
          />
        )}
      />
      <Controller
        name="newsletterId"
        control={control}
        rules={{ required: 'Please select a newsletter' }}
        render={({ field }) => (
          <Autocomplete
            disabled={isDisabled}
            options={newsletterOptions}
            autoComplete
            value={newsletterOptions.find((option) => option === field.value) ?? null}
            renderInput={(params): JSX.Element => (
              <TextField
                {...params}
                variant="outlined"
                label="Newsletter ID"
                error={errors.newsletterId !== undefined}
                inputRef={field.ref}
                helperText={errors.newsletterId?.message ?? newsletterWarning}
              />
            )}
            onChange={(_, option): void => {
              field.onChange(option ?? '');
              void handleSubmit(onChange)();
            }}
          />
        )}
      />
    </Container>
  );
};

const PuzzlesMessageEditor: React.FC<{
  onValidationChange: (isValid: boolean) => void;
}> = ({ onValidationChange }) => {
  useEffect(() => {
    onValidationChange(true);
  }, [onValidationChange]);

  return (
    <Container>
      <Typography variant="body1">
        Puzzle messages cannot be configured from Reader Revenue Control Panel.
      </Typography>
    </Container>
  );
};

interface Inline1VariantEditorProps {
  testName: string;
  variant: Inline1Variant;
  onChange: (variant: Inline1Variant) => void;
  onValidationChange: (isValid: boolean) => void;
  onMessageTypeChange: (messageType: Inline1MessageType) => void;
  isDisabled: boolean;
  inline1EditorConfig: Inline1EditorConfig;
  testName: string;
}

const Inline1VariantEditor: React.FC<Inline1VariantEditorProps> = ({
  testName,
  variant,
  onChange,
  onValidationChange,
  onMessageTypeChange,
  isDisabled,
  inline1EditorConfig,
  testName,
}: Inline1VariantEditorProps) => {
  const setValidationStatusForField = useValidation(onValidationChange);
  const onMessageValidationChange = useCallback(
    (isValid: boolean) => setValidationStatusForField('message', isValid),
    [setValidationStatusForField],
  );
  const onBudgetValidationChange = useCallback(
    (isValid: boolean) => setValidationStatusForField('budget', isValid),
    [setValidationStatusForField],
  );
  let messageEditor: React.ReactElement;

  switch (variant.message.type) {
    case 'Inline1SupportMessage':
      messageEditor = (
        <SupportMessageEditor
          message={variant.message}
          onChange={(message) => onChange({ ...variant, message })}
          onValidationChange={onMessageValidationChange}
          isDisabled={isDisabled}
          inline1EditorConfig={inline1EditorConfig}
        />
      );
      break;
    case 'Inline1PuzzlesMessage':
      messageEditor = <PuzzlesMessageEditor onValidationChange={onMessageValidationChange} />;
      break;
    case 'Inline1NewsletterMessage':
      messageEditor = (
        <NewsletterMessageEditor
          message={variant.message}
          onChange={(message) => onChange({ ...variant, message })}
          onValidationChange={onMessageValidationChange}
          isDisabled={isDisabled}
          inline1EditorConfig={inline1EditorConfig}
        />
      );
      break;
  }

  return (
    <>
      <HorizontalRadioGroup>
        <TypedRadioGroup<Inline1MessageType>
          selectedValue={variant.message.type}
          onChange={onMessageTypeChange}
          isDisabled={isDisabled}
          labels={{
            Inline1SupportMessage: 'Supporter revenue / App download',
            Inline1PuzzlesMessage: 'Puzzles',
            Inline1NewsletterMessage: 'Newsletter sign ups',
          }}
        />
      </HorizontalRadioGroup>
      {messageEditor}

      <Container>
        <div style={{ display: 'flex', columnGap: 32, alignItems: 'flex-start' }}>
          <BidScoreEditor
            selectedBidScore={variant.bidScore === 1 ? 'High' : 'Low'}
            onBidScoreChange={(bidScore) =>
              onChange({ ...variant, bidScore: bidScore === 'High' ? 1 : 0 })
            }
            isDisabled={isDisabled}
          />
          <BudgetEditor
            key={variant.uuid}
            selectedBudget={variant.budget}
            onBudgetChange={(budget) => onChange({ ...variant, budget })}
            onValidationChange={onBudgetValidationChange}
            isDisabled={isDisabled}
            testName={testName}
          />
          <PerformanceButton key={testName} testName={testName} />
        </div>
      </Container>
    </>
  );
};

export default Inline1VariantEditor;
