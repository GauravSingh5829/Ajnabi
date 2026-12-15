import React from 'react';

export const Connect4 = ({ board, onMove, winner, mySymbol, isMyTurn, statusMessage }) => {
    const handleCellClick = (idx) => {
        if (winner || !isMyTurn) return;
        const col = idx % 7;
        let foundRow = -1;
        for (let r = 5; r >= 0; r--) {
            const i = r * 7 + col;
            if (!board[i]) {
                foundRow = i;
                break;
            }
        }
        if (foundRow !== -1) onMove(foundRow);
    };

    return (
        <div
            className="flex flex-col flex-1 p-2.5 sm:p-4 items-center justify-center relative h-full overflow-hidden rounded-[14px]"
            style={{ backgroundColor: 'var(--panel)' }}
        >
            {statusMessage && (
                <div className="absolute inset-0 flex items-center justify-center z-10 f-px text-sm" style={{ backgroundColor: 'var(--scrim)', color: 'var(--ink)' }}>
                    {statusMessage}
                </div>
            )}

            <div className="w-full flex items-center justify-between mb-2.5 max-w-[360px]">
                <h3 className="text-base sm:text-lg font-extrabold m-0" style={{ color: 'var(--ink)' }}>
                    connect 4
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
                className="grid grid-cols-7 gap-1 sm:gap-1.5 p-2 rounded-[16px]"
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
                        className="flex items-center justify-center rounded-lg transition-transform duration-100 active:scale-95 w-8 h-8 sm:w-11 sm:h-11 cursor-pointer"
                        style={{
                            backgroundColor: 'var(--bg)',
                            border: '1.5px solid var(--line-2)',
                        }}
                    >
                        {cell === 'X' && (
                            <div
                                className="w-5 h-5 sm:w-7 sm:h-7 rounded-full"
                                style={{ backgroundColor: 'var(--coral)', border: '1.5px solid var(--dark)' }}
                            />
                        )}
                        {cell === 'O' && (
                            <div
                                className="w-5 h-5 sm:w-7 sm:h-7 rounded-full"
                                style={{ backgroundColor: 'var(--sun)', border: '1.5px solid var(--dark)' }}
                            />
                        )}
                    </button>
                ))}
            </div>
        </div>
    );
};

export default Connect4;
