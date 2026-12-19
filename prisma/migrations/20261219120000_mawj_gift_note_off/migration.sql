-- Casho Mawj's gift card becomes opt-in (off by default). Switch it off for
-- every store on Mawj today by dropping any saved `giftNote` from the live
-- and draft layout overrides, so they fall back to the preset's new default.
UPDATE "StoreSettings"
SET "themeConfig" = "themeConfig" #- '{layoutOverrides,giftNote}'
WHERE "themeConfig" IS NOT NULL
  AND jsonb_typeof("themeConfig") = 'object'
  AND "themeConfig"->>'presetId' = 'mawj'
  AND "themeConfig" #> '{layoutOverrides,giftNote}' IS NOT NULL;

UPDATE "StoreSettings"
SET "draftThemeConfig" = "draftThemeConfig" #- '{layoutOverrides,giftNote}'
WHERE "draftThemeConfig" IS NOT NULL
  AND jsonb_typeof("draftThemeConfig") = 'object'
  AND "draftThemeConfig"->>'presetId' = 'mawj'
  AND "draftThemeConfig" #> '{layoutOverrides,giftNote}' IS NOT NULL;
