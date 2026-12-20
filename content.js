// Dein Lernstoff. lesson = Lektionskarten (t Titel, b Text, optional check). questions = Training und Boss.
// `code` in Backticks, **fett**, \n Zeilenumbruch. a = Index der richtigen Option.
window.CONTENT = {
  id: "prog1-midterm",
  title: "Prog 1 Quest",
  zones: [
    {
      id: "grundlagen", icon: "🌱", name: "Grundlagen und Rekursion",
      desc: "let, Funktionen, if, Endrekursion, Divergenz",
      lesson: [
        { t: "Alles ist ein Ausdruck", b: "Ein OCaml-Programm ist eine Folge von **Deklarationen**. `let x = 4 * 7 + 3` wertet die rechte Seite zu einem Wert aus und bindet `x` daran.\n\nNeue Deklaration desselben Namens **überschattet** die alte, ändert sie aber nie. Funktionen merken sich die Bindungen von dem Moment, in dem sie deklariert wurden (später heißt das Closure):\n`let x = 2`\n`let f (y : int) = x + y`\n`let x = 3`",
          check: { q: "Was ergibt danach `f 0`?", opts: ["2", "3", "Fehler", "0"], a: 0, why: "f hat beim Deklarieren x = 2 eingefroren. Das spätere x = 3 ist ein neues Objekt." } },
        { t: "Funktionen und if", b: "`let square (x : int) = x * x` hat den Typ `int -> int`. Funktionsanwendung bindet **stärker** als jeder Operator: `square 2 + 3` ist `(square 2) + 3`.\n\nWichtig fürs ganze Semester: bei `if e1 then e2 else e3` wird erst nur e1 ausgewertet, dann nur der passende Zweig. Nur deshalb kann Rekursion überhaupt aufhören.",
          check: { q: "Was ergibt `square 2 + 3`?", opts: ["7", "25", "Typfehler", "10"], a: 0, why: "(square 2) + 3 = 4 + 3." } },
        { t: "Rekursion und Endrekursion", b: "`let rec power (x, n) = if n > 0 then x * power (x, n - 1) else 1`\n\nNach dem rekursiven Aufruf wird hier noch multipliziert, der Aufruf ist **nicht** das Letzte. Endrekursiv heißt: das Ergebnis des Aufrufs wird sofort zurückgegeben. Dafür nimmt man einen **Akkumulator**:\n`let rec p (a, x, n) = if n < 1 then a else p (a * x, x, n - 1)`\nEndrekursion läuft mit konstantem Stack, Rechnung steckt in den Argumenten.",
          check: { q: "Welche ist endrekursiv?", opts: ["`f n = if n = 0 then 0 else 1 + f (n - 1)`", "`g n a = if n = 0 then a else g (n - 1) (a + 1)`", "Beide", "Keine"], a: 1, why: "Bei f wartet noch das `1 +` auf das Ergebnis, bei g nicht." } },
        { t: "Divergenz und Überlauf", b: "`let rec p x = p x` divergiert, braucht aber keinen Speicher (endrekursiv). `let rec q x = 0 + q x` divergiert und wächst bis Stack Overflow.\n\n`int` ist endlich: `Int.max_int + 1 = Int.min_int`. Zahlen liegen auf einem Ring und laufen über, ohne Fehler. Auch `/` und `mod` runden Richtung 0: `(-7) / 2 = -3`, `(-7) mod 2 = -1`.",
          check: { q: "Was ergibt `Int.max_int + 1 = Int.min_int`?", opts: ["true", "false", "Exception", "Typfehler"], a: 0, why: "Überlauf wrappt still auf die kleinste Zahl." } }
      ],
      questions: [
        { q: "`let rec foo (x, y, z) = if z = 0 then y - x else foo (x - 1, y + 1, z - 1)`\nWas ergibt `foo (3, -1, 4)`?", opts: ["4", "3", "5", "0"], a: 0, why: "Nach 4 Schritten: x = -1, y = 3, z = 0, also 3 - (-1) = 4." },
        { q: "Was ergibt `(-7) mod 2` in OCaml?", opts: ["1", "-1", "0", "Exception"], a: 1, why: "Der Quotient wird Richtung 0 gerundet, der Rest hat das Vorzeichen des Dividenden." },
        { q: "`let x = 2`, `let x = x * x`, `let x = x + 1`. Wert von x?", opts: ["5", "4", "3", "2"], a: 0, why: "2, dann 2*2 = 4, dann 4+1 = 5. Die rechte Seite nutzt jeweils das alte x." },
        { q: "`let rec p x = p x`. Was stimmt?", opts: ["endrekursiv und divergiert", "nicht endrekursiv, divergiert", "terminiert mit 0", "Stack Overflow garantiert"], a: 0, why: "Der Aufruf ist das Letzte, also kein Stackwachstum, aber es hört nie auf." },
        { q: "Warum kann man `if` nicht durch `let ifi (b, x, y) = if b then x else y` ersetzen?", opts: ["Alle Argumente werden vor dem Aufruf ausgewertet, auch der unbenutzte Zweig", "Der Typ passt nicht", "Funktionen dürfen kein bool nehmen", "if ist schneller"], a: 0, why: "Bei rekursiven Funktionen läuft dadurch der Basisfall nie an und es divergiert." }
      ]
    },
    {
      id: "hoeher", icon: "🧪", name: "Höhere Funktionen und Typen",
      desc: "Currying, iter, first, Polymorphismus, Typinferenz",
      lesson: [
        { t: "Currying", b: "`let mul (x : int) (y : int) = x * y` hat den Typ `int -> int -> int`, gelesen als `int -> (int -> int)`. Eine Funktion gibt eine Funktion zurück: `mul 7` ist selbst `int -> int`.\n\nRegeln: Anwendung ist **links**-assoziativ (`f a b = (f a) b`), der Pfeil ist **rechts**-assoziativ.",
          check: { q: "Welchen Typ hat `fun x y -> x > y`?", opts: ["'a -> 'a -> bool", "int -> int -> bool", "'a -> 'b -> bool", "bool"], a: 0, why: "Vergleiche sind polymorph, aber beide Seiten müssen denselben Typ haben." } },
        { t: "iter und first", b: "**Definite Iteration:** `iter f n s` wendet f genau n-mal auf s an, `iter f 3 s = f (f (f s))`.\nPotenzen ohne explizite Rekursion: `iter (fun a -> a * x) n 1`.\n\n**Indefinite Iteration:** `first p n` liefert das kleinste k >= n mit `p k`. Hier kann es divergieren, wenn nie ein k passt.",
          check: { q: "Was ergibt `iter (fun a -> a + 3) 4 1`?", opts: ["13", "12", "7", "16"], a: 0, why: "1, 4, 7, 10, 13. Vier Schritte." } },
        { t: "Polymorphie und Typinferenz", b: "Typvariablen (`'a`) heißen: hier darf jeder Typ stehen. `let compose f g x = f (g x)` hat den Typ `('a -> 'b) -> ('c -> 'a) -> 'c -> 'b`.\n\nTrick zum Herleiten: für jeden Parameter eine neue Typvariable, dann aus den Verwendungen Gleichungen ableiten. `if a then ...` zwingt a auf bool, `b + 1` zwingt b auf int.",
          check: { q: "Typ von `let f a b = if a then b else b + 1`?", opts: ["bool -> int -> int", "'a -> 'a -> 'a", "bool -> 'a -> 'a", "int -> int -> int"], a: 0, why: "a ist Bedingung (bool), b wird mit + benutzt (int), beide Zweige int." } }
      ],
      questions: [
        { q: "Typ von `let f x y z = x (y z)`?", opts: ["('a -> 'b) -> ('c -> 'a) -> 'c -> 'b", "('a -> 'b) -> ('a -> 'c) -> 'a -> 'c", "'a -> 'b -> 'c -> 'd", "('a -> 'a) -> 'a -> 'a -> 'a"], a: 0, why: "z : 'c, y z : 'a, x (y z) : 'b. Genau compose." },
        { q: "`first (fun k -> k * k > 20) 0` ergibt?", opts: ["5", "4", "20", "21"], a: 0, why: "4*4 = 16 ist nicht > 20, 5*5 = 25 schon." },
        { q: "`iter (fun (a, b) -> (b, a)) 3 (1, 2)` ergibt?", opts: ["(1, 2)", "(2, 1)", "(3, 3)", "Typfehler"], a: 1, why: "Ungerade Anzahl Vertauschungen, also vertauscht." },
        { q: "Warum hat `let f = id id` den Typ `'_weak1 -> '_weak1`?", opts: ["Die rechte Seite ist eine Anwendung und wird nicht generalisiert (Value Restriction)", "id ist nicht polymorph", "Wegen eines OCaml-Bugs", "Weil rec fehlt"], a: 0, why: "Nur Werte (Abstraktionen, Konstanten, Bezeichner) werden generalisiert. Eta-Expansion `let f x = id id x` hilft." },
        { q: "Warum ist `fun (f : t) -> (f 1, f 1.)` für kein t wohlgetypt?", opts: ["Parameter sind monomorph, f müsste int- und float-Argumente nehmen", "1. ist ungültig", "Tupel dürfen keine Funktionen enthalten", "f muss rekursiv sein"], a: 0, why: "Nur let-gebundene Bezeichner können polymorph sein, Funktionsparameter nie." }
      ]
    },
    {
      id: "listen", icon: "📜", name: "Listen und Folds",
      desc: "Cons, Pattern Matching, map, filter, foldl, foldr",
      lesson: [
        { t: "Listen sind verschachtelte Paare", b: "`[1; 2; 3]` ist nur Schreibweise für `1 :: 2 :: 3 :: []`. Eine Liste ist leer oder `x :: xr` aus Kopf und Rest. Genau diese zwei Fälle matcht man:\n`let rec length xs = match xs with`\n`  | [] -> 0`\n`  | _ :: xr -> 1 + length xr`\n\n`::` und `@` sind **rechts**-assoziativ, `::` bindet stärker als `@`.",
          check: { q: "Was ergibt `[1] @ 2 :: [3]`?", opts: ["[1; 2; 3]", "Typfehler", "[1; [2; 3]]", "[2; 3; 1]"], a: 0, why: "Erst `2 :: [3]`, dann `[1] @ [2; 3]`." } },
        { t: "map, filter, exists", b: "`map f [x1; ...; xn] = [f x1; ...; f xn]`. `filter p xs` behält Elemente mit `p x = true`. `exists p xs` fragt, ob mindestens eines passt. Alle drei sind nur Rekursion über Kopf und Rest, nichts Magisches.",
          check: { q: "Was ergibt `filter (fun x -> x mod 2 = 0) [1; 2; 3; 4]`?", opts: ["[2; 4]", "[1; 3]", "[2; 4; 6]", "[]"], a: 0, why: "Nur 2 und 4 sind gerade." } },
        { t: "foldl und foldr", b: "Fold faltet eine Liste zu **einem** Wert.\n`foldl f acc [x1; x2; x3] = f (f (f acc x1) x2) x3` (von links, **endrekursiv**).\n`foldr f [x1; x2; x3] acc = f x1 (f x2 (f x3 acc))` (von rechts, nicht endrekursiv).\n\nMerkregel: der Akkumulator steht in foldl links vom Listenargument, in foldr rechts. Fast alles geht als Fold, zum Beispiel `rev xs = foldl (fun ys y -> y :: ys) [] xs`.",
          check: { q: "Was ergibt `foldl (fun acc x -> x :: acc) [] [1; 2; 3]`?", opts: ["[3; 2; 1]", "[1; 2; 3]", "[1; 2; 3; []]", "6"], a: 0, why: "1 wird zuerst vorn eingefügt, dann 2 davor, dann 3 davor." } }
      ],
      questions: [
        { q: "`foldr (fun x acc -> x :: acc) [1; 2; 3] [9]` ergibt?", opts: ["[1; 2; 3; 9]", "[9; 1; 2; 3]", "[3; 2; 1; 9]", "[9]"], a: 0, why: "foldr rekonstruiert die Liste und hängt den Start [9] hinten an." },
        { q: "Welche Signatur hat foldl in der Vorlesung?", opts: ["('acc -> 'a -> 'acc) -> 'acc -> 'a list -> 'acc", "('a -> 'acc -> 'acc) -> 'a list -> 'acc -> 'acc", "('a -> 'b) -> 'a list -> 'b list", "('a -> bool) -> 'a list -> bool"], a: 0, why: "Option 2 ist foldr. Beim foldl steht der Akkumulator links." },
        { q: "Welche der beiden ist endrekursiv?", opts: ["foldl", "foldr", "beide", "keine"], a: 0, why: "Bei foldr wartet `f x (...)` nach dem rekursiven Aufruf noch auf das Ergebnis." },
        { q: "Wie wächst die Laufzeit von `rev xr @ [x]`-Reversal in der Listenlänge?", opts: ["quadratisch", "linear", "logarithmisch", "exponentiell"], a: 0, why: "Jedes @ kostet linear, und es passiert n-mal. Das foldl-rev ist dagegen linear." },
        { q: "`map (fun x -> x * 2) (filter (fun x -> x > 1) [1; 2; 3])`?", opts: ["[4; 6]", "[2; 4; 6]", "[2; 3]", "[1; 4; 6]"], a: 0, why: "Erst filter ergibt [2; 3], dann verdoppeln." }
      ]
    }
  ]
};
