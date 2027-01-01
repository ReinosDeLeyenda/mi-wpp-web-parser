window.WPP_AI_GUESS.register("V5", "18291", "CMSG", "OP_3288", {
  opcode: "OP_3288",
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
      title: "CMSG_GUILD_OFFICER_REMOVE_MEMBER [3288 / 0x0CD8] (V5 / Build 18291 - WPP Fork)",
      consumed: ${off} /  bytes,
      fields
    };
  }
});
