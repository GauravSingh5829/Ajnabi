import React from 'react';
import TicTacToe from './TicTacToe';
import Connect4 from './Connect4';
import DotsBoxes from './DotsBoxes';
import GuessNumber from './GuessNumber';
import TugOfWar from './TugOfWar';
import TypingSpeed from './TypingSpeed';
import TwoTruths from './TwoTruths';

export const GameBoard = ({ gameType, board, onMove, winner, mySymbol, isMyTurn, statusMessage }) => {
    if (gameType === 'dotsboxes') {
        return <DotsBoxes board={board} onMove={onMove} winner={winner} mySymbol={mySymbol} isMyTurn={isMyTurn} statusMessage={statusMessage} />;
    }
    if (gameType === 'tictactoe') {
        return <TicTacToe board={board} onMove={onMove} winner={winner} mySymbol={mySymbol} isMyTurn={isMyTurn} statusMessage={statusMessage} />;
    }
    if (gameType === 'connect4') {
        return <Connect4 board={board} onMove={onMove} winner={winner} mySymbol={mySymbol} isMyTurn={isMyTurn} statusMessage={statusMessage} />;
    }
    if (gameType === 'guessnumber') {
        return <GuessNumber board={board} onMove={onMove} winner={winner} mySymbol={mySymbol} isMyTurn={isMyTurn} statusMessage={statusMessage} />;
    }
    if (gameType === 'tugofwar') {
        return <TugOfWar board={board} onMove={onMove} winner={winner} mySymbol={mySymbol} statusMessage={statusMessage} />;
    }
    if (gameType === 'typing') {
        return <TypingSpeed board={board} onMove={onMove} winner={winner} mySymbol={mySymbol} statusMessage={statusMessage} />;
    }
    if (gameType === 'twotruths') {
        return <TwoTruths board={board} onMove={onMove} winner={winner} mySymbol={mySymbol} statusMessage={statusMessage} />;
    }
    return null;
};

export default GameBoard;
