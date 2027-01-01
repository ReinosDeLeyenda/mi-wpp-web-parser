window.WPP_AI_GUESS.register("V5", "16309", "CMSG", "OP_1826", {
  opcode: "OP_1826",
  guessedName: "CMSG_REQUEST_GUILD_PARTY_STATE",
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
      title: "CMSG_REQUEST_GUILD_PARTY_STATE [1826 / 0x0722] (V5 / Build 16309 - WPP Fork)",
      consumed: ${off} /  bytes,
      fields
    };
  }
});
