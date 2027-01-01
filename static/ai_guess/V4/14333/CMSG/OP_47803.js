window.WPP_AI_GUESS.register("V4", "14333", "CMSG", "OP_47803", {
  opcode: "OP_47803",
  guessedName: "CMSG_MINIGAME_MOVE",
  parse(bytes) {
    const { readU32, readI32, readU16, readF32, readPackedGuid, readFullGuid } = window.WPP_AI_GUESS.helpers;
    const dv = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
    let off = 0;
    const fields = [];
    const fg_8 = readFullGuid(bytes, off); if (!fg_8) return null;
    fields.push(["GUID", fg_9.formatted]); off = fg_9.offset;
    if (off + 1 > bytes.length) return null;
    fields.push(["MoveType", ${bytes[off]}]); off += 1;
    if (off + 4 > bytes.length) return null;
    fields.push(["Param", ${readU32(bytes, off)} (0x${readU32(bytes, off).toString(16).toUpperCase().padStart(8, '0')})]); off += 4;
    return {
      title: "CMSG_MINIGAME_MOVE [47803 / 0xBABB] (V4 / Build 14333 - WPP Fork)",
      consumed: ${off} /  bytes,
      fields
    };
  }
});
