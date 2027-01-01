window.WPP_AI_GUESS.register("V4", "15595", "CMSG", "OP_4646", {
  opcode: "OP_4646",
  guessedName: "CMSG_GUILD_GET_ROSTER",
  parse(bytes) {
    const { readU32, readI32, readU16, readF32, readPackedGuid, readFullGuid } = window.WPP_AI_GUESS.helpers;
    const dv = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
    let off = 0;
    const fields = [];
    const fg_8 = readFullGuid(bytes, off); if (!fg_8) return null;
    fields.push(["Guild GUID", fg_9.formatted]); off = fg_9.offset;
    const fg_10 = readFullGuid(bytes, off); if (!fg_10) return null;
    fields.push(["Player GUID", fg_11.formatted]); off = fg_11.offset;
    return {
      title: "CMSG_GUILD_GET_ROSTER [4646 / 0x1226] (V4 / Build 15595 - WPP Fork)",
      consumed: ${off} /  bytes,
      fields
    };
  }
});
