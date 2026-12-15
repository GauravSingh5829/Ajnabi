import React from 'react';

export const TicTacToe = ({ board, onMove, winner, mySymbol, isMyTurn, statusMessage }) => {
    const handleCellClick = (idx) => {
        if (winner || !isMyTurn) return;
        if (board[idx]) return;
        onMove(idx);
    };

    return (
        <div
            className="flex flex-col flex-1 p-3 sm:p-4 items-center justify-center relative h-full overflow-hidden rounded-[14px]"
            style={{ backgroundColor: 'var(--panel)' }}
        >
            {statusMessage && (
                <div className="absolute inset-0 flex items-center justify-center z-10 f-px text-sm" style={{ backgroundColor: 'var(--scrim)', color: 'var(--ink)' }}>
                    {statusMessage}
                </div>
            )}

            <div className="w-full flex items-center justify-between mb-3 max-w-[260px]">
                <h3 className="text-base sm:text-lg font-extrabold m-0" style={{ color: 'var(--ink)' }}>
                    tic-tac-toe
                </h3>
                <span
                    className="f-px px-2.5 py-1 rounded-lg text-[10px]"
                    style={
                        winner || isMyTurn
                            ? { backgroundColor: 'var(--lime)', color: 'var(--dark)', border: '1.5px solid var(--dark)' }
                            : { backgroundColor: 'var(--panel-2)', color: 'var(--dim)', border: '1.5px solid var(--line-2)' }
                    }
                >
                    {winner
                        ? winner === 'draw' ? 'draw!' : winner === mySymbol ? 'you won!' : 'you lost'
                        : isMyTurn ? 'your turn' : 'their turn'}
                </span>
            </div>

            <div
                className="grid grid-cols-3 gap-2 p-2.5 rounded-[16px]"
                style={{
                    backgroundColor: 'var(--panel-2)',
                    border: 'var(--b) solid var(--acc-line)',
                    boxShadow: '0 4px 0 0 var(--sh)',
                }}
            >
                {Array.isArray(board) && board.map((cell, idx) => (
                    <button
                        key={idx}
                        type="button"
                        onClick={() => handleCellClick(idx)}
                        className="flex items-center justify-center rounded-xl transition-transform duration-100 active:scale-95 w-16 h-16 sm:w-20 sm:h-20 text-3xl sm:text-4xl font-extrabold cursor-pointer"
                        style={{
                            backgroundColor: cell ? 'var(--panel)' : 'var(--bg)',
                            border: 'var(--b) solid var(--line-2)',
                            color: cell === 'X' ? 'var(--acc)' : cell === 'O' ? 'var(--coral)' : 'var(--ink)',
                        }}
                    >
                        {cell}
                    </button>
                ))}
            </div>
        </div>
    );
};

export default TicTacToe;
