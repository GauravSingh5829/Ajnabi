import React from 'react';

export const ReactionBoard = ({ onClick, gameState, result }) => {
    if (result) {
        return (
            <div
                className="flex flex-col flex-1 p-4 items-center justify-center h-full rounded-[14px]"
                style={{ backgroundColor: 'var(--panel)' }}
            >
                <div className="f-px mb-2" style={{ color: 'var(--acc)' }}>
                    REACTION RESULT
                </div>
                <div className="text-5xl mb-3">{result.winner === 'me' ? '⚡' : '🐢'}</div>
                <div
                    className="text-2xl sm:text-3xl font-extrabold mb-1"
                    style={{ color: result.winner === 'me' ? 'var(--acc)' : 'var(--coral)' }}
                >
                    {result.winner === 'me' ? 'You Won!' : 'Stranger Won'}
                </div>
                <div className="f-mono text-base font-bold" style={{ color: 'var(--soft)' }}>
                    {result.falseStart
                        ? (result.winner === 'me' ? 'stranger tapped early (false start!)' : 'you tapped too early!')
                        : `${result.time}ms`}
                </div>
            </div>
        );
    }

    return (
        <div
            onMouseDown={gameState !== 'clicked' ? onClick : undefined}
            onTouchStart={gameState !== 'clicked' ? (e) => { e.preventDefault(); onClick(); } : undefined}
            className="flex flex-col flex-1 items-center justify-center h-full cursor-pointer transition-colors duration-150 select-none rounded-[14px] p-4"
            style={{
                backgroundColor: gameState === 'waiting' ? 'var(--coral)' : 'var(--lime)',
                color: 'var(--dark)',
                border: 'var(--b) solid var(--dark)',
            }}
        >
            {gameState === 'waiting' ? (
                <div className="text-center">
                    <div className="text-5xl mb-3">🔴</div>
                    <h3 className="text-xl sm:text-2xl font-extrabold uppercase tracking-wide m-0">
                        Wait for Lime...
                    </h3>
                    <p className="f-mono text-xs mt-1 opacity-80">don&apos;t tap early!</p>
                </div>
            ) : (
                <div className="text-center animate-bounce">
                    <div className="text-5xl mb-3">⚡</div>
                    <h3 className="text-2xl sm:text-3xl font-extrabold uppercase tracking-wide m-0">
                        TAP NOW!
                    </h3>
                </div>
            )}
        </div>
    );
};

export default ReactionBoard;
