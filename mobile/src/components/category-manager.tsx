import { useState } from 'react';
import { Alert, Pressable, StyleSheet, Text, TextInput, View } from 'react-native';

import { CATEGORY_COLOURS, DEFAULT_CATEGORY_COLOUR, type Category } from '@core/domain';

import { Brand, BrandFont, BrandRadius, BrandSpace } from '@/constants/brand';
import { useStore, useStoreApi } from '@/data/store-provider';

/** Create, rename, recolour, reorder and delete categories (web: Settings/CategoryManager). */
export function CategoryManager() {
  const { categories } = useStore();
  const store = useStoreApi();
  const [newName, setNewName] = useState('');

  const move = (index: number, dir: -1 | 1) => {
    const next = [...categories];
    const target = index + dir;
    if (target < 0 || target >= next.length) return;
    const [item] = next.splice(index, 1);
    if (item) next.splice(target, 0, item);
    void store.reorderCategories(next.map((c) => c.id));
  };

  const confirmDelete = (category: Category) =>
    Alert.alert(
      `Delete “${category.name}”?`,
      'Its projects move to Uncategorised. The projects themselves are kept.',
      [
        { text: 'Cancel', style: 'cancel' },
        { text: 'Delete category', style: 'destructive', onPress: () => void store.deleteCategory(category.id) },
      ],
    );

  const add = () => {
    const name = newName.trim();
    if (!name) return;
    void store.createCategory({ name, colour: DEFAULT_CATEGORY_COLOUR });
    setNewName('');
  };

  return (
    <View style={styles.manager}>
      {categories.length === 0 ? <Text style={styles.empty}>No categories yet.</Text> : null}
      {categories.map((category, index) => (
        <CategoryRow
          // Remount on a remote rename (e.g. from the web) so the field shows it.
          key={`${category.id}:${category.name}`}
          category={category}
          isFirst={index === 0}
          isLast={index === categories.length - 1}
          onMove={(dir) => move(index, dir)}
          onRename={(name) => void store.updateCategory(category.id, { name })}
          onRecolour={(colour) => void store.updateCategory(category.id, { colour })}
          onDelete={() => confirmDelete(category)}
        />
      ))}
      <View style={styles.addRow}>
        <TextInput
          style={[styles.name, styles.flex]}
          value={newName}
          onChangeText={setNewName}
          onSubmitEditing={add}
          placeholder="new category"
          placeholderTextColor={Brand.ink500}
          returnKeyType="done"
          selectionColor={Brand.brass}
        />
        <Pressable
          accessibilityRole="button"
          accessibilityState={{ disabled: !newName.trim() }}
          disabled={!newName.trim()}
          onPress={add}
          style={[styles.addBtn, !newName.trim() && styles.addBtnDisabled]}>
          <Text style={[styles.addLabel, !newName.trim() && styles.muted]}>Add</Text>
        </Pressable>
      </View>
    </View>
  );
}

function CategoryRow({
  category,
  isFirst,
  isLast,
  onMove,
  onRename,
  onRecolour,
  onDelete,
}: {
  category: Category;
  isFirst: boolean;
  isLast: boolean;
  onMove: (dir: -1 | 1) => void;
  onRename: (name: string) => void;
  onRecolour: (colour: string) => void;
  onDelete: () => void;
}) {
  const [name, setName] = useState(category.name);
  const [picking, setPicking] = useState(false);

  const commitName = () => {
    const value = name.trim();
    if (value && value !== category.name) onRename(value);
    else setName(category.name);
  };

  return (
    <View style={styles.rowWrap}>
      <View style={styles.row}>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={`Colour for ${category.name}`}
          onPress={() => setPicking((v) => !v)}
          hitSlop={8}
          style={[styles.swatch, { backgroundColor: category.colour }]}
        />
        <TextInput
          style={[styles.name, styles.flex]}
          value={name}
          onChangeText={setName}
          onBlur={commitName}
          onSubmitEditing={commitName}
          returnKeyType="done"
          accessibilityLabel={`Rename ${category.name}`}
          selectionColor={Brand.brass}
        />
        <IconBtn label="↑" a11y={`Move ${category.name} up`} disabled={isFirst} onPress={() => onMove(-1)} />
        <IconBtn label="↓" a11y={`Move ${category.name} down`} disabled={isLast} onPress={() => onMove(1)} />
        <Pressable accessibilityRole="button" onPress={onDelete} hitSlop={6} style={styles.remove}>
          <Text style={styles.removeLabel}>delete</Text>
        </Pressable>
      </View>
      {picking ? (
        <View style={styles.swatchGrid}>
          {CATEGORY_COLOURS.map((c) => (
            <Pressable
              key={c.id}
              accessibilityRole="button"
              accessibilityLabel={c.label}
              accessibilityState={{ selected: c.hex === category.colour }}
              onPress={() => {
                onRecolour(c.hex);
                setPicking(false);
              }}
              style={[
                styles.swatchOption,
                { backgroundColor: c.hex },
                c.hex === category.colour && styles.swatchActive,
              ]}
            />
          ))}
        </View>
      ) : null}
    </View>
  );
}

function IconBtn({ label, a11y, disabled, onPress }: { label: string; a11y: string; disabled: boolean; onPress: () => void }) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={a11y}
      accessibilityState={{ disabled }}
      disabled={disabled}
      onPress={onPress}
      style={styles.arrow}>
      <Text style={[styles.arrowLabel, disabled && styles.arrowDisabled]}>{label}</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  manager: { gap: BrandSpace[2] },
  flex: { flex: 1 },
  empty: { fontFamily: BrandFont.body, fontSize: 14, color: Brand.ink500 },
  rowWrap: { gap: BrandSpace[2] },
  row: { flexDirection: 'row', alignItems: 'center', gap: BrandSpace[2] },
  swatch: { width: 24, height: 24, borderRadius: 12, borderWidth: 1, borderColor: Brand.rule },
  name: {
    minHeight: 44,
    paddingHorizontal: BrandSpace[3],
    fontFamily: BrandFont.body,
    fontSize: 15,
    color: Brand.ink100,
    backgroundColor: Brand.vault700,
    borderWidth: 1,
    borderColor: Brand.rule,
    borderRadius: BrandRadius.sm,
  },
  arrow: { width: 36, height: 44, alignItems: 'center', justifyContent: 'center' },
  arrowLabel: { fontSize: 18, color: Brand.ink300 },
  arrowDisabled: { color: Brand.vault600 },
  remove: { minHeight: 44, justifyContent: 'center', paddingLeft: BrandSpace[1] },
  removeLabel: { fontFamily: BrandFont.mono, fontSize: 12, color: Brand.danger },
  swatchGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: BrandSpace[3], paddingLeft: 32 },
  swatchOption: { width: 32, height: 32, borderRadius: 16, borderWidth: 2, borderColor: 'transparent' },
  swatchActive: { borderColor: Brand.ink100 },
  addRow: { flexDirection: 'row', alignItems: 'center', gap: BrandSpace[2], marginTop: BrandSpace[2] },
  addBtn: {
    minHeight: 44,
    justifyContent: 'center',
    paddingHorizontal: BrandSpace[4],
    backgroundColor: Brand.brass,
    borderRadius: BrandRadius.sm,
  },
  addBtnDisabled: { backgroundColor: Brand.vault600 },
  addLabel: { fontFamily: BrandFont.body, fontWeight: '600', fontSize: 15, color: Brand.vault900 },
  muted: { color: Brand.ink500 },
});
