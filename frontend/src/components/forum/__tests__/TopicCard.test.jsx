import { render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { describe, expect, it, vi } from 'vitest';
import TopicCard from '../TopicCard';

function renderTopicCard(props = {}) {
  const topic = {
    id: 'topic-1',
    title: 'Como testar um tópico?',
    content: 'Conteúdo',
    tags: [],
    repliesCount: 0,
    votes: 0,
    hasVoted: false,
    ...props.topic,
  };

  return render(
    <MemoryRouter>
      <TopicCard
        topic={topic}
        canVote={props.canVote}
        isAdmin={false}
        isMentor={false}
        onOpen={vi.fn()}
        onEdit={vi.fn()}
        onDelete={vi.fn()}
        onUpvote={vi.fn()}
      />
    </MemoryRouter>,
  );
}

describe('TopicCard', () => {
  it('does not show a vote control when voting is disallowed for the topic author', () => {
    renderTopicCard({ canVote: false });

    expect(screen.queryByRole('button')).not.toBeInTheDocument();
  });

  it('keeps the remove-vote control visible for an existing vote', () => {
    renderTopicCard({ canVote: true, topic: { hasVoted: true, votes: 1 } });

    expect(screen.getByRole('button', { name: /remover voto/i })).toBeInTheDocument();
  });
});
