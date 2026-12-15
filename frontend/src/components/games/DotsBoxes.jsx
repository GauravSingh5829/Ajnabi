import React from 'react';

export const DotsBoxes = ({ board, onMove, winner, mySymbol, isMyTurn, statusMessage }) => {
    const handleHLineClick = (r, c) => {
        if (winner || !isMyTurn) return;
        const index = r * 5 + c;
        if (board.hLines && board.hLines[index]) return;
        onMove({ type: 'h', index });
    };

    const handleVLineClick = (r, c) => {
        if (winner || !isMyTurn) return;
        const index = r * 6 + c;
        if (board.vLines && board.vLines[index]) return;
        onMove({ type: 'v', index });
    };

    const xScore = board.boxes ? board.boxes.filter(b => b === 'X').length : 0;
    const oScore = board.boxes ? board.boxes.filter(b => b === 'O').length : 0;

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

            <div className="w-full flex items-center justify-between mb-2 max-w-[320px]">
                <h3 className="text-base sm:text-lg font-extrabold m-0" style={{ color: 'var(--ink)' }}>
                    dots &amp; boxes
                </h3>
                <div className="flex items-center gap-2 f-mono text-xs font-bold">
                    <span className="px-2 py-0.5 rounded" style={{ backgroundColor: 'var(--lime)', color: 'var(--dark)', border: '1.4px solid var(--dark)' }}>
                        X: {xScore}
                    </span>
                    <span className="px-2 py-0.5 rounded" style={{ backgroundColor: 'var(--coral)', color: 'var(--dark)', border: '1.4px solid var(--dark)' }}>
                        O: {oScore}
                    </span>
                </div>
            </div>

            <div className="f-px text-[10px] mb-2" style={{ color: isMyTurn ? 'var(--acc)' : 'var(--dim)' }}>
                {winner ? (winner === mySymbol ? 'you won!' : 'you lost') : isMyTurn ? 'your turn (complete a box!)' : 'their turn'}
            </div>

            <div
                className="flex flex-col p-3 rounded-[16px] select-none"
                style={{
                    backgroundColor: 'var(--panel-2)',
                    border: 'var(--b) solid var(--acc-line)',
                    boxShadow: '0 4px 0 0 var(--sh)',
                }}
            >
                {Array.from({ length: 6 }).map((_, r) => (
                    <React.Fragment key={r}>
                        <div className="flex">
                            {Array.from({ length: 6 }).map((_, c) => (
                                <div key={`dot-${r}-${c}`} className="flex items-center">
                                    <div
                                        className="w-2.5 h-2.5 sm:w-3 sm:h-3 rounded-full z-20 relative"
                                        style={{ backgroundColor: 'var(--ink)' }}
                                    />
                                    {c < 5 && (
                                        <div
                                            onClick={(e) => { e.stopPropagation(); handleHLineClick(r, c); }}
                                            className="h-2.5 sm:h-3 w-8 sm:w-11 transition-colors cursor-pointer z-10 rounded-full"
                                            style={{
                                                backgroundColor: board.hLines && board.hLines[r * 5 + c] ? 'var(--ink)' : 'var(--line)',
                                            }}
                                        />
                                    )}
                                </div>
                            ))}
                        </div>

                        {r < 5 && (
                            <div className="flex">
                                {Array.from({ length: 6 }).map((_, c) => (
                                    <React.Fragment key={`vrow-${r}-${c}`}>
                                        <div
                                            onClick={(e) => { e.stopPropagation(); handleVLineClick(r, c); }}
                                            className="w-2.5 sm:w-3 h-8 sm:h-11 transition-colors cursor-pointer z-10 rounded-full"
                                            style={{
                                                backgroundColor: board.vLines && board.vLines[r * 6 + c] ? 'var(--ink)' : 'var(--line)',
                                            }}
                                        />
                                        {c < 5 && (
                                            <div className="w-8 sm:w-11 h-8 sm:h-11 flex items-center justify-center">
                                                {board.boxes && board.boxes[r * 5 + c] && (
                                                    <span
                                                        className="text-lg font-extrabold"
                                                        style={{ color: board.boxes[r * 5 + c] === 'X' ? 'var(--acc)' : 'var(--coral)' }}
                                                    >
                                                        {board.boxes[r * 5 + c]}
                                                    </span>
                                                )}
                                            </div>
                                        )}
                                    </React.Fragment>
                                ))}
                            </div>
                        )}
                    </React.Fragment>
                ))}
            </div>
        </div>
    );
};

export default DotsBoxes;
