window.WPP_AI_GUESS.register("V4", "13329", "CMSG", "OP_65506", {
  opcode: "OP_65506",
  guessedName: "CMSG_GUILD_OFFICER_REMOVE_MEMBER",
  parse(bytes) {
    const { readU32, readI32, readU16, readF32, readPackedGuid, readFullGuid } = window.WPP_AI_GUESS.helpers;
    const dv = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
    let off = 0;
    const fields = [];
    const fg_8 = readFullGuid(bytes, off); if (!fg_8) return null;
    fields.push(["Target GUID", fg_9.formatted]); off = fg_9.offset;
    const fg_10 = readFullGuid(bytes, off); if (!fg_10) return null;
    fields.push(["Removee GUID", fg_11.formatted]); off = fg_11.offset;
    return {
      title: "CMSG_GUILD_OFFICER_REMOVE_MEMBER [65506 / 0xFFE2] (V4 / Build 13329 - WPP Fork)",
      consumed: ${off} /  bytes,
      fields
    };
  }
});
