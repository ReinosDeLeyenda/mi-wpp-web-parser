window.WPP_AI_GUESS.register("V5", "18291", "CMSG", "OP_39", {
  opcode: "OP_39",
  guessedName: "CMSG_NEUTRAL_PLAYER_SELECT_FACTION",
  parse(bytes) {
    const { readU32, readI32, readU16, readF32, readPackedGuid, readFullGuid } = window.WPP_AI_GUESS.helpers;
    const dv = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
    let off = 0;
    const fields = [];
    if (off + 4 > bytes.length) return null;
    fields.push(["Option", ${readU32(bytes, off)} (0x${readU32(bytes, off).toString(16).toUpperCase().padStart(8, '0')})]); off += 4;
    return {
      title: "CMSG_NEUTRAL_PLAYER_SELECT_FACTION [39 / 0x0027] (V5 / Build 18291 - WPP Fork)",
      consumed: ${off} /  bytes,
      fields
    };
  }
});
