window.WPP_AI_GUESS.register("V5", "16057", "SMSG", "OP_3321", {
  opcode: "OP_3321",
  guessedName: "SMSG_NAME_QUERY_RESPONSE",
  parse(bytes) {
    if (bytes.length < 7) return null;
    const { readPackedGuid } = window.WPP_AI_GUESS.helpers;
    let off = 0;
    const guid = readPackedGuid(bytes, off); if (!guid) return null; off = guid.offset;
    const unknown = bytes[off++];
    let name = "(Not Found / Empty)";
    if (off < bytes.length) {
      let end = off;
      while (end < bytes.length && bytes[end] !== 0) end++;
      if (end > off) {
        name = new TextDecoder("utf-8").decode(bytes.slice(off, end));
        off = end + 1;
      }
    }
    const fields = [
      ["Player GUID", guid.formatted],
      ["Status / Found Flag", `${unknown}`],
      ["Character Name", name]
    ];
    if (off + 3 <= bytes.length) {
      fields.push(["Race / Gender / Class", `Race: ${bytes[off]}, Gender: ${bytes[off + 1]}, Class: ${bytes[off + 2]}`]);
    }
    return { title: "SMSG_NAME_QUERY_RESPONSE [3321 / 0x0CF9] (V5 / Build 16057)", consumed: `${bytes.length} / ${bytes.length} bytes`, fields };
  }
});