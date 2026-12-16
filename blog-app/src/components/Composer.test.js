import {fireEvent, render, screen} from '@testing-library/react';
import Composer from './Composer';

test('preview renders formatting and preserves literal HTML as text', () => {
  render(<Composer initial={'## Title\n**Read** <img src="x"/>'}/>);
  fireEvent.click(screen.getByText('Preview'));
  expect(screen.getByRole('heading')).toHaveTextContent('Title');
  expect(screen.getByText('Read').tagName).toBe('STRONG');
  expect(screen.queryByRole('img')).toBeNull();
  fireEvent.click(screen.getByText('Edit'));
  expect(screen.getByLabelText('Content')).toHaveValue('## Title\n**Read** <img src="x"/>');
});

test('bold applies to selected text only', () => {
  render(<Composer initial="A story"/>);
  const editor = screen.getByLabelText('Content');
  editor.setSelectionRange(2,7);
  fireEvent.click(screen.getByRole('button',{name:'Bold'}));
  expect(editor).toHaveValue('A **story**');
});
