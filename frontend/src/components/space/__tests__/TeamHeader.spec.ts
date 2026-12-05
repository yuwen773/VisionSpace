import { mount } from '@vue/test-utils'
import { defineComponent, h } from 'vue'
import { expect, it } from 'vitest'
import TeamHeader from '../TeamHeader.vue'

it('emits the exact decimal ID of the selected team', async () => {
  const teamId = '9007199254740993'
  const wrapper = mount(TeamHeader, {
    props: {
      space: { id: 9002 },
      teams: [
        { space: { id: 9002, spaceName: '当前团队' } },
        // The generated type is numeric, but Java Long values arrive as strings.
        { space: { id: teamId as unknown as number, spaceName: '另一个团队' } },
      ],
    },
    global: {
      stubs: {
        ADropdown: defineComponent({
          inheritAttrs: false,
          setup:
            (_, { slots }) =>
            () =>
              slots.overlay?.(),
        }),
        AMenu: defineComponent({
          inheritAttrs: false,
          props: { items: Array<{ key: string; label: string; disabled: boolean }> },
          emits: ['click'],
          setup:
            (props, { emit }) =>
            () =>
              props.items?.map(({ key, label, disabled }) =>
                h('button', { disabled, onClick: () => emit('click', { key }) }, label),
              ),
        }),
      },
    },
  })

  await wrapper.get('button:not([disabled])').trigger('click')

  expect(wrapper.emitted('switch-team')).toEqual([[teamId]])
})
