import React from 'react';
import { render, screen } from '@testing-library/react';
import Notification from '../components/Notification';

describe('Notification', () => {
  it('renders the message', () => {
    render(<Notification message="操作成功" />);
    expect(screen.getByText('操作成功')).toBeInTheDocument();
  });

  it('defaults to success type', () => {
    const { container } = render(<Notification message="测试消息" />);
    expect(container.firstChild).toHaveClass('notification');
    expect(container.firstChild).toHaveClass('success');
  });

  it('applies error type class when type is error', () => {
    const { container } = render(<Notification message="错误消息" type="error" />);
    expect(container.firstChild).toHaveClass('notification');
    expect(container.firstChild).toHaveClass('error');
    expect(container.firstChild).not.toHaveClass('success');
  });

  it('applies info type class when type is info', () => {
    const { container } = render(<Notification message="提示消息" type="info" />);
    expect(container.firstChild).toHaveClass('notification');
    expect(container.firstChild).toHaveClass('info');
    expect(container.firstChild).not.toHaveClass('success');
  });
});
