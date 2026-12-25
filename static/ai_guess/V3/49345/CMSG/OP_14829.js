window.WPP_AI_GUESS.register("V3", "49345", "CMSG", "OP_14829", {
  opcode: "OP_14829",
  parse(bytes) {
    const { readU16, readU32, readI32, readF32, readPackedGuid128 } = window.WPP_AI_GUESS.helpers;
    const mover = readPackedGuid128(bytes, 0);
    if (!mover || mover.offset + 24 > bytes.length) return null;
    let off = mover.offset + 12;
    const x = readF32(bytes, off).toFixed(3); off += 4;
    const y = readF32(bytes, off).toFixed(3); off += 4;
    const z = readF32(bytes, off).toFixed(3); off += 4;
    return {
      title: "CMSG_MOVE_STOP_TURN [14829 / 0x39ED] (V3 / Build 49345)",
      consumed: `${bytes.length} / ${bytes.length} bytes`,
      fields: [["Mover GUID", mover.formatted], ["Position (X, Y, Z)", `${x}, ${y}, ${z}`]]
    };
  }
});
