import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import { nextTick, defineComponent, ref, h } from 'vue'
import { mount, flushPromises } from '@vue/test-utils'
import { LONG_PRESS_MS } from '../src/composables/useLongPress'
import ScoreTable from '../src/components/ScoreTable.vue'

const baseProps = {
  players: ['甲', '乙', '丙'],
  rows: [
    [1, -1, null],
    [2, null, null],
  ],
  totals: [3, -1, 0],
}

const mountTable = (props = {}, options = {}) =>
  mount(ScoreTable, { props: { ...baseProps, ...props }, ...options })

describe('ScoreTable', () => {
  it('顯示分數與總分', () => {
    const w = mountTable()
    const cells = w.findAll('[data-test="cell"]').map((c) => c.text())
    expect(cells).toEqual(['+1', '-1', '·', '+2', '·', '·'])
    expect(w.findAll('[data-test="total"]').map((c) => c.text())).toEqual(['+3', '-1', '0'])
  })

  it('輸贏未相抵的局顯示提示', () => {
    const w = mountTable()
    // 第 1 局 1 + (-1) = 0，第 2 局 = 2
    expect(w.findAll('[data-test="unbalanced"]')).toHaveLength(1)
  })

  it('一般模式不顯示拖曳與刪除', () => {
    const w = mountTable()
    expect(w.find('[data-test="grip-row"]').exists()).toBe(false)
    expect(w.find('[data-test="remove-row"]').exists()).toBe(false)
    expect(w.find('[data-test="remove-player"]').exists()).toBe(false)
  })

  it('點格子送出 pick', async () => {
    const w = mountTable()
    await w.findAll('[data-test="cell"]')[4].trigger('click')
    expect(w.emitted('pick')).toEqual([[1, 1]])
  })

  it('修改選手名稱送出 rename', async () => {
    const w = mountTable()
    await w.findAll('input')[1].setValue('阿華')
    expect(w.emitted('rename')).toEqual([[1, '阿華']])
  })

  it('新增選手', async () => {
    const w = mountTable()
    await w.find('[data-test="add-player"]').trigger('click')
    expect(w.emitted('add-player')).toHaveLength(1)
  })

  it('劃掉總分按鈕送出 toggle-struck，已劃掉的總分加上刪除線', async () => {
    const w = mountTable({ struck: [false, true, false] })
    const totals = w.findAll('[data-test="total"]')
    expect(totals[1].classes()).toContain('line-through')
    expect(totals[0].classes()).not.toContain('line-through')
    const toggles = w.findAll('[data-test="toggle-struck"]')
    expect(toggles).toHaveLength(3)
    expect(toggles[1].attributes('aria-pressed')).toBe('true')
    await toggles[2].trigger('click')
    expect(w.emitted('toggle-struck')).toEqual([[2]])
  })

  it('選手名稱輸入中顯示完成按鈕，點擊後結束輸入', async () => {
    const w = mountTable({}, { attachTo: document.body })
    const input = w.findAll('input')[0]
    const done = () => w.findAll('[data-test="done-input"]')[0]
    expect(done().isVisible()).toBe(false)
    input.element.focus()
    await input.trigger('focus')
    expect(done().isVisible()).toBe(true)
    await done().trigger('click')
    expect(document.activeElement).not.toBe(input.element)
    expect(done().isVisible()).toBe(false)
    w.unmount()
  })

  describe('短按選取', () => {
    it('點局號顯示該局的刪除按鈕，再點一次取消', async () => {
      const w = mountTable()
      await w.findAll('[data-test="row-number"]')[1].trigger('click')
      expect(w.findAll('[data-test="remove-row"]')).toHaveLength(1)
      await w.find('[data-test="remove-row"]').trigger('click')
      expect(w.emitted('remove-row')).toEqual([[1]])
      await w.findAll('[data-test="row-number"]')[1].trigger('click')
      expect(w.find('[data-test="remove-row"]').exists()).toBe(false)
    })

    it('點選手名稱顯示該選手的刪除按鈕並聚焦輸入框', async () => {
      const w = mountTable({}, { attachTo: document.body })
      await w.findAll('[data-test="player-cell"]')[2].trigger('click')
      expect(w.findAll('[data-test="remove-player"]')).toHaveLength(1)
      expect(document.activeElement).toBe(w.findAll('input')[2].element)
      await w.find('[data-test="remove-player"]').trigger('click')
      expect(w.emitted('remove-player')).toEqual([[2]])
      w.unmount()
    })

    it('改名後按完成，刪除按鈕一併收起', async () => {
      const w = mountTable({}, { attachTo: document.body })
      await w.findAll('[data-test="player-cell"]')[1].trigger('click')
      expect(w.find('[data-test="remove-player"]').exists()).toBe(true)
      await w.findAll('[data-test="done-input"]')[1].trigger('click')
      expect(document.activeElement).not.toBe(w.findAll('input')[1].element)
      expect(w.find('[data-test="remove-player"]').exists()).toBe(false)
      w.unmount()
    })

    it('注音選字時按 Enter（Safari：keyCode 229）不結束改名', async () => {
      const w = mountTable({}, { attachTo: document.body })
      await w.findAll('[data-test="player-cell"]')[1].trigger('click')
      const input = w.findAll('input')[1]
      await input.trigger('keydown', { key: 'Enter', keyCode: 229 })
      expect(document.activeElement).toBe(input.element)
      expect(w.find('[data-test="remove-player"]').exists()).toBe(true)
      await input.trigger('keydown', { key: 'Enter', keyCode: 13 })
      expect(document.activeElement).not.toBe(input.element)
      expect(w.find('[data-test="remove-player"]').exists()).toBe(false)
      w.unmount()
    })

    it('在選取範圍外點擊即取消選取，但按下時版面不變', async () => {
      const w = mountTable({}, { attachTo: document.body })
      await w.findAll('[data-test="row-number"]')[0].trigger('click')
      const cell = w.findAll('[data-test="cell"]')[3]
      await cell.trigger('pointerdown')
      expect(w.find('[data-test="remove-row"]').exists()).toBe(true)
      await cell.trigger('pointerup')
      await cell.trigger('click')
      expect(w.find('[data-test="remove-row"]').exists()).toBe(false)
      w.unmount()
    })

    it('選取選手時點局號：按下不收起刪除列，點擊後改選該局', async () => {
      const w = mountTable({}, { attachTo: document.body })
      await w.findAll('[data-test="player-cell"]')[0].trigger('click')
      const num = w.findAll('[data-test="row-number"]')[1]
      await num.trigger('pointerdown', { button: 0 })
      w.findAll('input')[0].element.blur() // 按下別處時輸入框失焦
      await nextTick()
      expect(w.find('[data-test="remove-player"]').exists()).toBe(true)
      await num.trigger('pointerup')
      await num.trigger('click')
      expect(w.find('[data-test="remove-player"]').exists()).toBe(false)
      expect(w.findAll('[data-test="remove-row"]')).toHaveLength(1)
      w.unmount()
    })

    it('開始捲動（pointercancel）即取消選取', async () => {
      const w = mountTable({}, { attachTo: document.body })
      await w.findAll('[data-test="row-number"]')[0].trigger('click')
      const cell = w.findAll('[data-test="cell"]')[3]
      await cell.trigger('pointerdown')
      await cell.trigger('pointercancel')
      expect(w.find('[data-test="remove-row"]').exists()).toBe(false)
      w.unmount()
    })

    it('只剩 2 位選手時無法刪除選手', async () => {
      const w = mountTable({ players: ['甲', '乙'], rows: [[1, -1]], totals: [1, -1] })
      await w.findAll('[data-test="player-cell"]')[0].trigger('click')
      expect(w.find('[data-test="remove-player"]').attributes('disabled')).toBeDefined()
    })
  })

  describe('長按拖曳', () => {
    beforeEach(() => vi.useFakeTimers())
    afterEach(() => vi.useRealTimers())

    const grips = (w) => w.findAll('[data-test="drag-grip"]')
    const longPress = async (el) => {
      await el.trigger('pointerdown', { button: 0, clientX: 0, clientY: 0 })
      vi.advanceTimersByTime(LONG_PRESS_MS)
      await nextTick()
    }
    const onWindow = async (type, init = {}) => {
      window.dispatchEvent(new MouseEvent(type, init))
      await nextTick()
    }

    it('長按局號出現拖曳圖示，拖動送出 move-row，放開即結束', async () => {
      const w = mountTable({}, { attachTo: document.body })
      const num = w.findAll('[data-test="row-number"]')[0]
      await longPress(num)
      expect(grips(w)).toHaveLength(1)
      expect(w.findAll('[data-row]')[0].find('[data-test="drag-grip"]').exists()).toBe(true)
      // jsdom 的版面都是 0，指標在最後一項之後即移到最後
      await onWindow('pointermove', { clientX: 0, clientY: 100 })
      expect(w.emitted('move-row')).toEqual([[0, 1]])
      expect(w.findAll('[data-row]')[1].find('[data-test="drag-grip"]').exists()).toBe(true)
      await onWindow('pointerup')
      expect(grips(w)).toHaveLength(0)
      // 放開後的 click 不當作選取
      await num.trigger('click')
      expect(w.find('[data-test="remove-row"]').exists()).toBe(false)
      // 結束後移動指標不再排序
      await onWindow('pointermove', { clientX: 0, clientY: -100 })
      expect(w.emitted('move-row')).toHaveLength(1)
      w.unmount()
    })

    it('長按選手名稱可左右拖動，pointercancel 也會結束', async () => {
      const w = mountTable({}, { attachTo: document.body })
      await longPress(w.findAll('[data-test="player-cell"]')[0])
      expect(grips(w)).toHaveLength(1)
      await onWindow('pointermove', { clientX: 100, clientY: 0 })
      expect(w.emitted('move-player')).toEqual([[0, 2]])
      await onWindow('pointercancel')
      expect(grips(w)).toHaveLength(0)
      w.unmount()
    })

    it('拖曳中阻止觸控捲動，長按成立前不阻止', async () => {
      const w = mountTable({}, { attachTo: document.body })
      const num = w.findAll('[data-test="row-number"]')[0]
      const touchMove = () => {
        const ev = new Event('touchmove', { bubbles: true, cancelable: true })
        num.element.dispatchEvent(ev)
        return ev.defaultPrevented
      }
      await num.trigger('pointerdown', { button: 0, clientX: 0, clientY: 0 })
      expect(touchMove()).toBe(false)
      vi.advanceTimersByTime(LONG_PRESS_MS)
      expect(touchMove()).toBe(true)
      await onWindow('pointerup')
      expect(touchMove()).toBe(false)
      w.unmount()
    })

    it('移動（捲動）或太快放開不會觸發', async () => {
      const w = mountTable()
      const cell = w.findAll('[data-test="player-cell"]')[0]
      await cell.trigger('pointerdown', { button: 0, clientX: 0, clientY: 0 })
      await cell.trigger('pointermove', { clientX: 0, clientY: 20 })
      vi.advanceTimersByTime(LONG_PRESS_MS)
      await cell.trigger('pointerdown', { button: 0, clientX: 0, clientY: 0 })
      vi.advanceTimersByTime(LONG_PRESS_MS - 100)
      await cell.trigger('pointerup')
      vi.advanceTimersByTime(200)
      await nextTick()
      expect(grips(w)).toHaveLength(0)
    })

    it('Android 先送出 contextmenu 時立即開始拖曳，且不顯示選單', async () => {
      const w = mountTable()
      const cell = w.findAll('[data-test="player-cell"]')[1]
      await cell.trigger('pointerdown', { button: 0, clientX: 0, clientY: 0 })
      const ev = new MouseEvent('contextmenu', { bubbles: true, cancelable: true })
      cell.element.dispatchEvent(ev)
      await nextTick()
      expect(ev.defaultPrevented).toBe(true)
      expect(grips(w)).toHaveLength(1)
      await onWindow('pointerup')
      w.unmount()
    })

    it('沒有按住時的右鍵不會開始拖曳', async () => {
      const w = mountTable()
      await w.findAll('[data-test="player-cell"]')[1].trigger('contextmenu')
      expect(grips(w)).toHaveLength(0)
    })

    it('在改名中的輸入框長按（contextmenu）保留原生選單', async () => {
      const w = mountTable()
      await w.findAll('[data-test="player-cell"]')[0].trigger('click')
      const ev = new MouseEvent('contextmenu', { bubbles: true, cancelable: true })
      w.findAll('input')[0].element.dispatchEvent(ev)
      expect(ev.defaultPrevented).toBe(false)
      expect(grips(w)).toHaveLength(0)
    })
  })

  // iOS：在輸入框長按（放大鏡／選字選單）後，pointerup 與 pointercancel 可能都不會送出，
  // 下一次點擊也可能只收到 pointerdown
  describe('iOS 長按輸入框後漏掉 pointerup', () => {
    beforeEach(() => vi.useFakeTimers())
    afterEach(() => vi.useRealTimers())

    const selectAndLongPressInput = async (w, c = 1) => {
      await w.findAll('[data-test="player-cell"]')[c].trigger('click')
      await w.findAll('input')[c].trigger('pointerdown', { button: 0 }) // 沒有 pointerup
      vi.advanceTimersByTime(800)
    }

    it('按鍵盤 Enter 仍會收起垃圾桶', async () => {
      const w = mountTable({}, { attachTo: document.body })
      await selectAndLongPressInput(w)
      await w.findAll('input')[1].trigger('keydown', { key: 'Enter', keyCode: 13 })
      expect(w.find('[data-test="remove-player"]').exists()).toBe(false)
      w.unmount()
    })

    it('按完成鈕只收到 pointerdown 時不會開始拖曳', async () => {
      const w = mountTable({}, { attachTo: document.body })
      await selectAndLongPressInput(w)
      await w.findAll('[data-test="done-input"]')[1].trigger('pointerdown', { button: 0 })
      vi.advanceTimersByTime(LONG_PRESS_MS * 2)
      await nextTick()
      expect(w.find('[data-test="drag-grip"]').exists()).toBe(false)
      w.unmount()
    })

    it('按完成鈕會收起垃圾桶', async () => {
      const w = mountTable({}, { attachTo: document.body })
      await selectAndLongPressInput(w)
      await w.findAll('[data-test="done-input"]')[1].trigger('pointerdown', { button: 0 })
      await w.findAll('[data-test="done-input"]')[1].trigger('click')
      expect(w.find('[data-test="remove-player"]').exists()).toBe(false)
      w.unmount()
    })

    it('其他方式失焦（如 iOS 鍵盤上方的「完成」）也會收起垃圾桶', async () => {
      const w = mountTable({}, { attachTo: document.body })
      await selectAndLongPressInput(w)
      vi.advanceTimersByTime(700) // 長按後再去按鍵盤上方的「完成」，總計已超過 1 秒
      w.findAll('input')[1].element.blur()
      await nextTick()
      expect(w.find('[data-test="remove-player"]').exists()).toBe(false)
      w.unmount()
    })
  })

  describe('Alt + 方向鍵移動', () => {
    it('局號上下移動，焦點跟著該局', async () => {
      const w = mountTable({}, { attachTo: document.body })
      const nums = () => w.findAll('[data-test="row-number"]')
      await nums()[0].trigger('keydown', { key: 'ArrowDown' }) // 沒按 Alt
      await nums()[0].trigger('keydown', { key: 'ArrowUp', altKey: true }) // 已到邊界
      await nums()[0].trigger('keydown', { key: 'ArrowLeft', altKey: true }) // 方向不符
      await nums()[0].trigger('keydown', { key: 'ArrowDown', altKey: true })
      expect(w.emitted('move-row')).toEqual([[0, 1]])
      expect(document.activeElement).toBe(nums()[1].element)
      w.unmount()
    })

    it('資料實際移動後仍保持選取，可連續移動多次', async () => {
      // 父層以 splice 移動資料（與 useBoard 相同，長度會短暫改變）
      const Parent = defineComponent({
        setup() {
          const rows = ref([[1], [2], [3]])
          const moveRow = (from, to) => rows.value.splice(to, 0, rows.value.splice(from, 1)[0])
          return () =>
            h(ScoreTable, { players: ['甲'], rows: rows.value, totals: [6], onMoveRow: moveRow })
        },
      })
      const w = mount(Parent, { attachTo: document.body })
      await w.findAll('[data-test="row-number"]')[0].trigger('click')
      for (let i = 0; i < 2; i++) {
        document.activeElement.dispatchEvent(
          new KeyboardEvent('keydown', { key: 'ArrowDown', altKey: true, bubbles: true }),
        )
        await flushPromises()
      }
      expect(w.findAll('[data-test="row-number"]').map((b) => b.text())).toEqual(['1', '2', '3'])
      expect(w.findAll('[data-test="cell"]').map((c) => c.text())).toEqual(['+2', '+3', '+1'])
      expect(w.findAll('[data-test="remove-row"]')).toHaveLength(1)
      expect(w.findAll('[data-row]')[2].find('[data-test="remove-row"]').exists()).toBe(true)
      w.unmount()
    })

    it('點選局號後直接按 Alt + 方向鍵即可移動（焦點留在局號上）', async () => {
      const w = mountTable({}, { attachTo: document.body })
      await w.findAll('[data-test="row-number"]')[0].trigger('click')
      expect(w.findAll('[data-test="remove-row"]')).toHaveLength(1)
      const focused = document.activeElement
      expect(focused).toBe(w.findAll('[data-test="row-number"]')[0].element)
      focused.dispatchEvent(
        new KeyboardEvent('keydown', { key: 'ArrowDown', altKey: true, bubbles: true }),
      )
      await nextTick()
      expect(w.emitted('move-row')).toEqual([[0, 1]])
      expect(document.activeElement).toBe(w.findAll('[data-test="row-number"]')[1].element)
      // 選取跟著該局移動
      const removeRow = w.find('[data-test="remove-row"]').element.closest('[data-row]')
      expect(
        w
          .findAll('[data-row]')
          .map((x) => x.element)
          .indexOf(removeRow),
      ).toBe(1)
      w.unmount()
    })

    it('選手名稱左右移動，選取與焦點跟著該選手', async () => {
      const w = mountTable({}, { attachTo: document.body })
      await w.findAll('[data-test="player-cell"]')[1].trigger('click')
      await w.findAll('input')[1].trigger('keydown', { key: 'ArrowRight', altKey: true })
      await w.findAll('input')[2].trigger('keydown', { key: 'ArrowRight', altKey: true }) // 已到邊界
      expect(w.emitted('move-player')).toEqual([[1, 2]])
      expect(document.activeElement).toBe(w.findAll('input')[2].element)
      const removeTh = w.find('[data-test="remove-player"]').element.closest('th')
      expect([...removeTh.parentElement.children].indexOf(removeTh)).toBe(3)
      w.unmount()
    })
  })
})
