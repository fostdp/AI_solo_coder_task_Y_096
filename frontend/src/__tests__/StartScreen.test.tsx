import React from 'react';
import { render, screen, fireEvent } from '@testing-library/react';
import StartScreen from '../components/StartScreen';

describe('StartScreen', () => {
  const mockCreatePlayer = jest.fn();

  beforeEach(() => {
    mockCreatePlayer.mockClear();
  });

  it('renders the game title', () => {
    render(<StartScreen onCreatePlayer={mockCreatePlayer} />);
    expect(screen.getByText('🍳 厨房大亨')).toBeInTheDocument();
  });

  it('renders the game description', () => {
    render(<StartScreen onCreatePlayer={mockCreatePlayer} />);
    expect(screen.getByText(/成为最棒的餐厅老板/)).toBeInTheDocument();
  });

  it('has an input for restaurant name', () => {
    render(<StartScreen onCreatePlayer={mockCreatePlayer} />);
    const input = screen.getByPlaceholderText('输入你的餐厅名字');
    expect(input).toBeInTheDocument();
  });

  it('disables submit button when input is empty', () => {
    render(<StartScreen onCreatePlayer={mockCreatePlayer} />);
    const button = screen.getByRole('button', { name: /开始游戏/ });
    expect(button).toBeDisabled();
  });

  it('enables submit button when input has value', () => {
    render(<StartScreen onCreatePlayer={mockCreatePlayer} />);
    const input = screen.getByPlaceholderText('输入你的餐厅名字');
    const button = screen.getByRole('button', { name: /开始游戏/ });

    fireEvent.change(input, { target: { value: '测试餐厅' } });
    expect(button).not.toBeDisabled();
  });

  it('calls onCreatePlayer with trimmed name when form is submitted', () => {
    render(<StartScreen onCreatePlayer={mockCreatePlayer} />);
    const input = screen.getByPlaceholderText('输入你的餐厅名字');
    const form = screen.getByRole('form');

    fireEvent.change(input, { target: { value: '  我的餐厅  ' } });
    fireEvent.submit(form);

    expect(mockCreatePlayer).toHaveBeenCalledTimes(1);
    expect(mockCreatePlayer).toHaveBeenCalledWith('我的餐厅');
  });

  it('does not call onCreatePlayer when input is only whitespace', () => {
    render(<StartScreen onCreatePlayer={mockCreatePlayer} />);
    const input = screen.getByPlaceholderText('输入你的餐厅名字');
    const form = screen.getByRole('form');

    fireEvent.change(input, { target: { value: '   ' } });
    fireEvent.submit(form);

    expect(mockCreatePlayer).not.toHaveBeenCalled();
  });

  it('truncates input to max length', () => {
    render(<StartScreen onCreatePlayer={mockCreatePlayer} />);
    const input = screen.getByPlaceholderText('输入你的餐厅名字');
    expect(input).toHaveAttribute('maxLength', '20');
  });
});
