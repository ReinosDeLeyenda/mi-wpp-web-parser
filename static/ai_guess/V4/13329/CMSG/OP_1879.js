window.WPP_AI_GUESS.register("V4", "13329", "CMSG", "OP_1879", {
  opcode: "OP_1879",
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
      title: "CMSG_GUILD_GET_ROSTER [1879 / 0x0757] (V4 / Build 13329 - WPP Fork)",
      consumed: ${off} /  bytes,
      fields
    };
  }
});
