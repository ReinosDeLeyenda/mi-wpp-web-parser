window.WPP_AI_GUESS.register("V3", "49345", "SMSG", "OP_9591", {
  opcode: "OP_9591",
  parse(bytes) {
    const { readU16, readU32, readI32, readF32, readPackedGuid128 } = window.WPP_AI_GUESS.helpers;
    if (bytes.length < 8) return null;
    const val0 = readU32(bytes, 0);
    const isZlib = (bytes[4] === 0x78);
    const fields = isZlib
      ? [["Compression", "Zlib (Deflate)"], ["Uncompressed Size", `${val0} bytes`]]
      : [["NumObj (Update Blocks)", `${val0}`], ["Map ID", `${readU16(bytes, 4)}`]];
    return { title: "SMSG_UPDATE_OBJECT [9591 / 0x2577] (V3 / Build 49345)", consumed: `${bytes.length} / ${bytes.length} bytes`, fields };
  }
});
